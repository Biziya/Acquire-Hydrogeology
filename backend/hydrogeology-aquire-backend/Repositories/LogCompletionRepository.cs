using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Repositories
{
    public class LogCompletionRepository : ILogCompletionRepository
    {
        private readonly ISqlConnectionFactory _connectionFactory;

        public LogCompletionRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<LogCompletion?> GetLogCompletionByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            const string sql = @"
SELECT  Id, DrillHoleId, StartDateTime
FROM    dbo.HG_LogCompletion
WHERE   DrillHoleId = @DrillHoleId;

SELECT  r.Id, r.LogCompletionId, r.Sequence, r.Length
FROM    dbo.HG_LogCompletionRod AS r
JOIN    dbo.HG_LogCompletion    AS l ON l.Id = r.LogCompletionId
WHERE   l.DrillHoleId = @DrillHoleId
ORDER BY r.Sequence;

SELECT  e.Id, e.LogCompletionId, e.Sequence, e.FromDateTime,
        e.DepthBottom, e.DepthTop, e.PhaseId, e.Bags, e.WeightKg, e.Comment
FROM    dbo.HG_LogCompletionEntry AS e
JOIN    dbo.HG_LogCompletion      AS l ON l.Id = e.LogCompletionId
WHERE   l.DrillHoleId = @DrillHoleId
ORDER BY e.Sequence;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var multi = await connection.QueryMultipleAsync(
                new CommandDefinition(sql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));

            var logCompletion = (await multi.ReadAsync<LogCompletion>()).FirstOrDefault();
            var rods = (await multi.ReadAsync<LogCompletionRod>()).ToList();
            var entries = (await multi.ReadAsync<LogCompletionEntry>()).ToList();

            if (logCompletion is null)
                return null;

            logCompletion.Rods = rods;
            logCompletion.Entries = entries;

            return logCompletion;
        }

        public async Task<LogCompletion> SaveLogCompletionAsync(
            LogCompletion logCompletion,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(logCompletion.DrillHoleId))
                throw new ArgumentException("DrillHoleId is required.", nameof(logCompletion));

            if (string.IsNullOrWhiteSpace(logCompletion.Id))
                logCompletion.Id = Guid.NewGuid().ToString();

            // Keyed on DrillHoleId, which carries the unique constraint.
            // Matching on Id would insert a duplicate the second time a hole
            // is saved from a client that generated a fresh one.
            const string upsertSql = @"
MERGE dbo.HG_LogCompletion AS t
USING (SELECT @DrillHoleId AS DrillHoleId) AS s
    ON t.DrillHoleId = s.DrillHoleId
WHEN MATCHED THEN UPDATE SET
    StartDateTime = @StartDateTime,
    ModifiedDate  = SYSUTCDATETIME()
WHEN NOT MATCHED THEN INSERT (Id, DrillHoleId, StartDateTime)
    VALUES (@Id, @DrillHoleId, @StartDateTime);";

            const string findIdSql = @"
SELECT Id FROM dbo.HG_LogCompletion WHERE DrillHoleId = @DrillHoleId;";

            const string deleteRodsSql = @"
DELETE FROM dbo.HG_LogCompletionRod WHERE LogCompletionId = @LogCompletionId;";

            const string insertRodSql = @"
INSERT INTO dbo.HG_LogCompletionRod (Id, LogCompletionId, Sequence, Length)
VALUES (@Id, @LogCompletionId, @Sequence, @Length);";

            const string deleteEntriesSql = @"
DELETE FROM dbo.HG_LogCompletionEntry WHERE LogCompletionId = @LogCompletionId;";

            const string insertEntrySql = @"
INSERT INTO dbo.HG_LogCompletionEntry
    (Id, LogCompletionId, Sequence, FromDateTime, DepthBottom, DepthTop,
     PhaseId, Bags, WeightKg, Comment)
VALUES
    (@Id, @LogCompletionId, @Sequence, @FromDateTime, @DepthBottom, @DepthTop,
     @PhaseId, @Bags, @WeightKg, @Comment);";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var transaction = connection.BeginTransaction();

            try
            {
                await connection.ExecuteAsync(new CommandDefinition(
                    upsertSql,
                    new { logCompletion.Id, logCompletion.DrillHoleId, logCompletion.StartDateTime },
                    transaction,
                    cancellationToken: cancellationToken));

                // On an update the stored id wins, so the children below attach
                // to the row that actually exists.
                var logId = await connection.ExecuteScalarAsync<string>(
                    new CommandDefinition(
                        findIdSql, new { logCompletion.DrillHoleId },
                        transaction, cancellationToken: cancellationToken))
                    ?? logCompletion.Id;

                logCompletion.Id = logId;

                await connection.ExecuteAsync(new CommandDefinition(
                    deleteRodsSql, new { LogCompletionId = logId },
                    transaction, cancellationToken: cancellationToken));

                var rodRows = (logCompletion.Rods ?? new List<LogCompletionRod>())
                    .Select((rod, index) => new
                    {
                        Id = string.IsNullOrWhiteSpace(rod.Id)
                            ? Guid.NewGuid().ToString()
                            : rod.Id,
                        LogCompletionId = logId,
                        // Position wins over any sequence the client sent:
                        // the running total depends on the order on screen.
                        Sequence = index + 1,
                        rod.Length,
                    })
                    .ToList();

                if (rodRows.Count > 0)
                {
                    await connection.ExecuteAsync(new CommandDefinition(
                        insertRodSql, rodRows, transaction, cancellationToken: cancellationToken));
                }

                await connection.ExecuteAsync(new CommandDefinition(
                    deleteEntriesSql, new { LogCompletionId = logId },
                    transaction, cancellationToken: cancellationToken));

                // R is read from the material reference table on every Save.
                // Only explicitly identified material mappings are used; the remaining
                // phases retain their own phase rate until mapped by the business.
                const string ratesSql = @"
SELECT p.Id AS PhaseId,
       CASE p.Id
         WHEN 'PHASE_CLAY' THEN b.KgPerBag
         WHEN 'PHASE_CEMENT' THEN c.KgPerBag
         WHEN 'PHASE_GELCEM' THEN g.KgPerBag
         WHEN 'PHASE_GRAVEL' THEN v.KgPerBag
         ELSE p.KgPerBag
       END AS Rate
FROM dbo.HG_CompletionPhase p
LEFT JOIN dbo.HG_REF_FillingMaterialSpec b ON b.Id = 'BENTONITE'
LEFT JOIN dbo.HG_REF_FillingMaterialSpec c ON c.Id = 'CEMENT'
LEFT JOIN dbo.HG_REF_FillingMaterialSpec g ON g.Id = 'GEL_CEMENT'
LEFT JOIN dbo.HG_REF_FillingMaterialSpec v ON v.Id = 'GRAVEL';";
                var rates = (await connection.QueryAsync<(string PhaseId, decimal? Rate)>(
                    new CommandDefinition(ratesSql, transaction: transaction, cancellationToken: cancellationToken)))
                    .ToDictionary(row => row.PhaseId, row => row.Rate);

                var incomingEntries = logCompletion.Entries ?? new List<LogCompletionEntry>();
                foreach (var entry in incomingEntries)
                {
                    if (!entry.Bags.HasValue || string.IsNullOrWhiteSpace(entry.PhaseId))
                    {
                        entry.WeightKg = null;
                        continue;
                    }
                    if (!rates.TryGetValue(entry.PhaseId, out var rate) || !rate.HasValue || rate.Value <= 0)
                        throw new ArgumentException($"Missing kg/bag reference rate for phase {entry.PhaseId}.");
                    entry.WeightKg = entry.Bags.Value * rate.Value;
                }

                var entryRows = incomingEntries
                    .Select((entry, index) => new
                    {
                        Id = string.IsNullOrWhiteSpace(entry.Id)
                            ? Guid.NewGuid().ToString()
                            : entry.Id,
                        LogCompletionId = logId,
                        // Order is load-bearing here: each row ends when the
                        // next begins, so renumbering by position keeps the
                        // derived durations correct.
                        Sequence = index + 1,
                        entry.FromDateTime,
                        entry.DepthBottom,
                        entry.DepthTop,
                        PhaseId = string.IsNullOrWhiteSpace(entry.PhaseId) ? null : entry.PhaseId,
                        entry.Bags,
                        entry.WeightKg,
                        Comment = entry.Comment ?? string.Empty,
                    })
                    .ToList();

                if (entryRows.Count > 0)
                {
                    await connection.ExecuteAsync(new CommandDefinition(
                        insertEntrySql, entryRows, transaction, cancellationToken: cancellationToken));
                }

                transaction.Commit();
            }
            catch
            {
                // Without this a failed insert would leave the deletes standing
                // and the hole would come back with an empty log.
                transaction.Rollback();
                throw;
            }

            return await GetLogCompletionByDrillHoleIdAsync(logCompletion.DrillHoleId, cancellationToken)
                   ?? logCompletion;
        }
    }
}
