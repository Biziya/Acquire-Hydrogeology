using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Repositories
{
    public class TubingInstructionRepository : ITubingInstructionRepository
    {
        private const string SelectColumns = @"
    Id, DrillHoleId, [Description], DiameterDn, DiameterOd, TemperatureControl,
    ScreenMaterial, CentralizerCount, GroundLevelDepth, TubingTopDepth,
    TubingBottomDepth, ScreenTopDepth, ScreenBottomDepth, GravelTopDepth,
    GravelBottomDepth, TotalDepth, WaterLevelDepth, CreatedDate, ModifiedDate";

        // TubeType holds a CasingEquipment id, so it is exposed as TubeTypeId.
        private const string SelectIntervalColumns = @"
    Id, DrillHoleId, Length, Diameter, TotalLength, TubeType AS TubeTypeId,
    ISNULL(HasCentralizer, 0) AS HasCentralizer,
    CentralizerPosition,
    ISNULL(Sequence, 0) AS Sequence";

        private readonly ISqlConnectionFactory _connectionFactory;

        private static string? NormalizeCentralizerPosition(string? position)
        {
            if (string.IsNullOrWhiteSpace(position)) return null;
            var normalized = position.Trim().ToLowerInvariant();
            if (normalized is not ("lower" or "middle" or "upper"))
                throw new ArgumentException("CentralizerPosition must be lower, middle or upper.");
            return normalized;
        }

        public TubingInstructionRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<List<TubingInstruction>> GetTubingInstructionsAsync(
            CancellationToken cancellationToken = default)
        {
            var sql = $@"
SELECT {SelectColumns}
FROM    dbo.HG_TubingInstruction
ORDER BY DrillHoleId;

SELECT {SelectIntervalColumns}
FROM    dbo.HG_TubingInterval
ORDER BY DrillHoleId, Sequence;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var multi = await connection.QueryMultipleAsync(
                new CommandDefinition(sql, cancellationToken: cancellationToken));

            var instructions = (await multi.ReadAsync<TubingInstruction>()).ToList();
            var intervals = (await multi.ReadAsync<TubingInterval>()).ToList();

            var intervalsByHole = intervals
                .GroupBy(interval => interval.DrillHoleId)
                .ToDictionary(group => group.Key, group => group.ToList());

            foreach (var instruction in instructions)
            {
                instruction.Intervals =
                    intervalsByHole.TryGetValue(instruction.DrillHoleId, out var list)
                        ? list
                        : new List<TubingInterval>();
            }

            return instructions;
        }

        public async Task<TubingInstruction?> GetTubingInstructionByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            var sql = $@"
SELECT {SelectColumns}
FROM    dbo.HG_TubingInstruction
WHERE   DrillHoleId = @DrillHoleId;

SELECT {SelectIntervalColumns}
FROM    dbo.HG_TubingInterval
WHERE   DrillHoleId = @DrillHoleId
ORDER BY Sequence;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var multi = await connection.QueryMultipleAsync(
                new CommandDefinition(sql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));

            var instruction = (await multi.ReadAsync<TubingInstruction>()).FirstOrDefault();
            var intervals = (await multi.ReadAsync<TubingInterval>()).ToList();

            if (instruction is not null)
                instruction.Intervals = intervals;

            return instruction;
        }

        public async Task<TubingInstruction> SaveTubingInstructionAsync(
            TubingInstruction tubingInstruction,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(tubingInstruction.DrillHoleId))
                throw new ArgumentException("DrillHoleId is required.", nameof(tubingInstruction));

            if (string.IsNullOrWhiteSpace(tubingInstruction.Id))
                tubingInstruction.Id = Guid.NewGuid().ToString();

            // Upsert keyed on DrillHoleId: the table carries a unique constraint
            // on it, so matching on Id instead would fail the second time a hole
            // is saved from a client that generated a fresh id.
            const string upsertSql = @"
MERGE dbo.HG_TubingInstruction AS t
USING (SELECT @DrillHoleId AS DrillHoleId) AS s
    ON t.DrillHoleId = s.DrillHoleId
WHEN MATCHED THEN UPDATE SET
    [Description]      = @Description,
    DiameterDn         = @DiameterDn,
    DiameterOd         = @DiameterOd,
    TemperatureControl = @TemperatureControl,
    ScreenMaterial    = @ScreenMaterial,
    CentralizerCount   = @CentralizerCount,
    GroundLevelDepth   = @GroundLevelDepth,
    TubingTopDepth     = @TubingTopDepth,
    TubingBottomDepth  = @TubingBottomDepth,
    ScreenTopDepth     = @ScreenTopDepth,
    ScreenBottomDepth  = @ScreenBottomDepth,
    GravelTopDepth     = @GravelTopDepth,
    GravelBottomDepth  = @GravelBottomDepth,
    TotalDepth         = @TotalDepth,
    WaterLevelDepth    = @WaterLevelDepth,
    ModifiedDate      = SYSUTCDATETIME()
WHEN NOT MATCHED THEN INSERT (
    Id, DrillHoleId, [Description], DiameterDn, DiameterOd, TemperatureControl,
    ScreenMaterial, CentralizerCount, GroundLevelDepth, TubingTopDepth,
    TubingBottomDepth, ScreenTopDepth, ScreenBottomDepth, GravelTopDepth,
    GravelBottomDepth, TotalDepth, WaterLevelDepth, ModifiedDate
) VALUES (
    @Id, @DrillHoleId, @Description, @DiameterDn, @DiameterOd, @TemperatureControl,
    @ScreenMaterial, @CentralizerCount, @GroundLevelDepth, @TubingTopDepth,
    @TubingBottomDepth, @ScreenTopDepth, @ScreenBottomDepth, @GravelTopDepth,
    @GravelBottomDepth, @TotalDepth, @WaterLevelDepth, SYSUTCDATETIME()
);";

            const string deleteIntervalsSql = @"
DELETE FROM dbo.HG_TubingInterval
WHERE  DrillHoleId = @DrillHoleId;";

            const string insertIntervalSql = @"
INSERT INTO dbo.HG_TubingInterval
    (Id, DrillHoleId, Length, Diameter, TotalLength, TubeType, HasCentralizer, CentralizerPosition, Sequence)
VALUES
    (@Id, @DrillHoleId, @Length, @Diameter, @TotalLength, @TubeTypeId, @HasCentralizer, @CentralizerPosition, @Sequence);";

            var drillHoleId = tubingInstruction.DrillHoleId;

            var intervalRows = (tubingInstruction.Intervals ?? new List<TubingInterval>())
                .Select((interval, index) => new
                {
                    Id = string.IsNullOrWhiteSpace(interval.Id)
                        ? Guid.NewGuid().ToString()
                        : interval.Id,
                    DrillHoleId = drillHoleId,
                    interval.Length,
                    interval.Diameter,
                    interval.TotalLength,
                    interval.TubeTypeId,
                    interval.HasCentralizer,
                    CentralizerPosition = interval.HasCentralizer == true
                        ? NormalizeCentralizerPosition(interval.CentralizerPosition)
                        : null,
                    // Trust position over whatever sequence the client sent:
                    // reordering in the UI is what the numbering means.
                    Sequence = interval.Sequence ?? index + 1,
                })
                .ToList();

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var transaction = connection.BeginTransaction();

            try
            {
                await connection.ExecuteAsync(new CommandDefinition(
                    upsertSql, tubingInstruction, transaction, cancellationToken: cancellationToken));

                await connection.ExecuteAsync(new CommandDefinition(
                    deleteIntervalsSql, new { DrillHoleId = drillHoleId },
                    transaction, cancellationToken: cancellationToken));

                if (intervalRows.Count > 0)
                {
                    await connection.ExecuteAsync(new CommandDefinition(
                        insertIntervalSql, intervalRows, transaction,
                        cancellationToken: cancellationToken));
                }

                transaction.Commit();
            }
            catch
            {
                transaction.Rollback();
                throw;
            }

            return await GetTubingInstructionByDrillHoleIdAsync(drillHoleId, cancellationToken)
                   ?? tubingInstruction;
        }
    }
}
