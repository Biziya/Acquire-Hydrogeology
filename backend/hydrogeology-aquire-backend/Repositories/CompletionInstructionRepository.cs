using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Repositories
{
    public class CompletionInstructionRepository : ICompletionInstructionRepository
    {
        private readonly ISqlConnectionFactory _connectionFactory;

        public CompletionInstructionRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<CompletionInstruction?> GetCompletionInstructionByDrillholeIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            // TOP 1 rather than a plain select: the UI treats completion as one
            // sheet per hole, and returning an array of them forced the client
            // to guess which was current.
            const string sql = @"
SELECT  TOP 1 Id, DrillHoleId, GroundLevelDepth, TubingBottomDepth,
        CreatedDate, ModifiedDate
FROM    dbo.HG_CompletionInstruction
WHERE   DrillHoleId = @DrillHoleId
ORDER BY CreatedDate DESC;

SELECT  fm.Id, fm.CompletionInstructionId, fm.MaterialType,
        fm.FromDepth, fm.ToDepth, fm.NameMn, fm.NameEn
FROM    dbo.HG_FillingMaterial       AS fm
JOIN    dbo.HG_CompletionInstruction AS ci ON ci.Id = fm.CompletionInstructionId
WHERE   ci.DrillHoleId = @DrillHoleId
ORDER BY fm.FromDepth;

SELECT  Id, DrillHoleId, Length, Diameter, TotalLength, TubeType AS TubeTypeId,
        ISNULL(HasCentralizer, 0) AS HasCentralizer,
        CentralizerPosition,
        ISNULL(Sequence, 0) AS Sequence
FROM    dbo.HG_TubingInterval
WHERE   DrillHoleId = @DrillHoleId
ORDER BY Sequence;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var multi = await connection.QueryMultipleAsync(
                new CommandDefinition(sql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));

            var instruction = (await multi.ReadAsync<CompletionInstruction>()).FirstOrDefault();
            var fillingMaterials = (await multi.ReadAsync<FillingMaterial>()).ToList();
            var intervals = (await multi.ReadAsync<TubingInterval>()).ToList();

            if (instruction is null)
                return null;

            instruction.FillingMaterials = fillingMaterials
                .Where(material => material.CompletionInstructionId == instruction.Id)
                .ToList();

            // Intervals are keyed by drill hole, so they are shared with the
            // tubing instruction rather than owned here.
            instruction.TubingIntervals = intervals;

            return instruction;
        }

        public async Task<CompletionInstruction> SaveCompletionInstructionAsync(
            CompletionInstruction completionInstruction,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(completionInstruction.DrillHoleId))
                throw new ArgumentException("DrillHoleId is required.", nameof(completionInstruction));

            var drillHoleId = completionInstruction.DrillHoleId;

            // Reuse the existing row for the hole when there is one, so repeated
            // saves update in place instead of stacking up sheets.
            const string findExistingSql = @"
SELECT  TOP 1 Id
FROM    dbo.HG_CompletionInstruction
WHERE   DrillHoleId = @DrillHoleId
ORDER BY CreatedDate DESC;";

            const string upsertSql = @"
MERGE dbo.HG_CompletionInstruction AS t
USING (SELECT @Id AS Id) AS s
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    DrillHoleId       = @DrillHoleId,
    GroundLevelDepth  = @GroundLevelDepth,
    TubingBottomDepth = @TubingBottomDepth,
    ModifiedDate      = SYSUTCDATETIME()
WHEN NOT MATCHED THEN INSERT
    (Id, DrillHoleId, GroundLevelDepth, TubingBottomDepth)
VALUES
    (@Id, @DrillHoleId, @GroundLevelDepth, @TubingBottomDepth);";

            const string deleteMaterialsSql = @"
DELETE FROM dbo.HG_FillingMaterial
WHERE  CompletionInstructionId = @CompletionInstructionId;";

            const string insertMaterialSql = @"
INSERT INTO dbo.HG_FillingMaterial
    (Id, CompletionInstructionId, MaterialType, FromDepth, ToDepth, NameMn, NameEn)
VALUES
    (@Id, @CompletionInstructionId, @MaterialType, @FromDepth, @ToDepth, @NameMn, @NameEn);";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var transaction = connection.BeginTransaction();

            try
            {
                var existingId = await connection.ExecuteScalarAsync<string?>(
                    new CommandDefinition(
                        findExistingSql, new { DrillHoleId = drillHoleId },
                        transaction, cancellationToken: cancellationToken));

                var instructionId = existingId
                    ?? (string.IsNullOrWhiteSpace(completionInstruction.Id)
                        ? Guid.NewGuid().ToString()
                        : completionInstruction.Id);

                completionInstruction.Id = instructionId;

                await connection.ExecuteAsync(new CommandDefinition(
                    upsertSql,
                    new
                    {
                        Id = instructionId,
                        DrillHoleId = drillHoleId,
                        completionInstruction.GroundLevelDepth,
                        completionInstruction.TubingBottomDepth,
                    },
                    transaction,
                    cancellationToken: cancellationToken));

                await connection.ExecuteAsync(new CommandDefinition(
                    deleteMaterialsSql, new { CompletionInstructionId = instructionId },
                    transaction, cancellationToken: cancellationToken));

                var materialRows = (completionInstruction.FillingMaterials ?? new List<FillingMaterial>())
                    .Select(material => new
                    {
                        Id = string.IsNullOrWhiteSpace(material.Id)
                            ? Guid.NewGuid().ToString()
                            : material.Id,
                        CompletionInstructionId = instructionId,
                        material.MaterialType,
                        // The column is NOT NULL; an unfilled box means 0.
                        FromDepth = material.FromDepth ?? 0m,
                        ToDepth = material.ToDepth ?? 0m,
                        material.NameMn,
                        material.NameEn,
                    })
                    .ToList();

                if (materialRows.Count > 0)
                {
                    await connection.ExecuteAsync(new CommandDefinition(
                        insertMaterialSql, materialRows, transaction,
                        cancellationToken: cancellationToken));
                }

                transaction.Commit();
            }
            catch
            {
                transaction.Rollback();
                throw;
            }

            return await GetCompletionInstructionByDrillholeIdAsync(drillHoleId, cancellationToken)
                   ?? completionInstruction;
        }
    }
}
