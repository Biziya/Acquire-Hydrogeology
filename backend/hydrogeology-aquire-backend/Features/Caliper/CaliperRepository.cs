using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using Microsoft.Data.SqlClient;

namespace hydrogeology_aquire_backend.Features.Caliper
{
    public class CaliperRepository : ICaliperRepository
    {
        private readonly ISqlConnectionFactory _connectionFactory;

        public CaliperRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<CaliperLog?> GetCaliperLogByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            const string sql = @"
SELECT  Id, DrillHoleId, FileName, WellName, Company, Field,
        LasDate, CaliperCurve, NullValue,
        BitDiameterMm, FinalDepthM, CasingVolumeL, ImportedDate
FROM    dbo.HG_CaliperLog
WHERE   DrillHoleId = @DrillHoleId;

SELECT  r.Id, r.CaliperLogId, r.Depth, r.Caliper, r.ImportedCaliper,
        r.IsFilled, r.IsEdited, r.IsSeed
FROM    dbo.HG_CaliperReading AS r
JOIN    dbo.HG_CaliperLog     AS l ON l.Id = r.CaliperLogId
WHERE   l.DrillHoleId = @DrillHoleId
ORDER BY r.Depth;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var multi = await connection.QueryMultipleAsync(
                new CommandDefinition(sql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));

            var caliperLog = (await multi.ReadAsync<CaliperLog>()).FirstOrDefault();
            var readings = (await multi.ReadAsync<CaliperReading>()).ToList();

            if (caliperLog is null)
                return null;

            caliperLog.Readings = readings;

            return caliperLog;
        }

        public async Task<CaliperLog> SaveCaliperLogAsync(
            CaliperLog caliperLog,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(caliperLog.DrillHoleId))
                throw new ArgumentException("DrillHoleId is required.", nameof(caliperLog));

            if (string.IsNullOrWhiteSpace(caliperLog.Id))
                caliperLog.Id = Guid.NewGuid().ToString();

            // Keyed on DrillHoleId, which carries the unique constraint.
            // Matching on Id would insert a duplicate the second time a hole
            // is saved from a client that generated a fresh one.
            const string upsertSql = @"
MERGE dbo.HG_CaliperLog AS t
USING (SELECT @DrillHoleId AS DrillHoleId) AS s
    ON t.DrillHoleId = s.DrillHoleId
WHEN MATCHED THEN UPDATE SET
    FileName      = @FileName,
    WellName      = @WellName,
    Company       = @Company,
    Field         = @Field,
    LasDate       = @LasDate,
    CaliperCurve  = @CaliperCurve,
    NullValue     = @NullValue,
    BitDiameterMm = @BitDiameterMm,
    FinalDepthM   = @FinalDepthM,
    CasingVolumeL = @CasingVolumeL,
    ImportedDate  = @ImportedDate,
    ModifiedDate  = SYSUTCDATETIME()
WHEN NOT MATCHED THEN INSERT
    (Id, DrillHoleId, FileName, WellName, Company, Field, LasDate,
     CaliperCurve, NullValue, BitDiameterMm, FinalDepthM, CasingVolumeL,
     ImportedDate)
    VALUES
    (@Id, @DrillHoleId, @FileName, @WellName, @Company, @Field, @LasDate,
     @CaliperCurve, @NullValue, @BitDiameterMm, @FinalDepthM, @CasingVolumeL,
     @ImportedDate);";

            const string findIdSql = @"
SELECT Id FROM dbo.HG_CaliperLog WHERE DrillHoleId = @DrillHoleId;";

            const string deleteReadingsSql = @"
DELETE FROM dbo.HG_CaliperReading WHERE CaliperLogId = @CaliperLogId;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var transaction = connection.BeginTransaction();

            try
            {
                await connection.ExecuteAsync(new CommandDefinition(
                    upsertSql,
                    new
                    {
                        caliperLog.Id,
                        caliperLog.DrillHoleId,
                        caliperLog.FileName,
                        caliperLog.WellName,
                        caliperLog.Company,
                        caliperLog.Field,
                        caliperLog.LasDate,
                        caliperLog.CaliperCurve,
                        caliperLog.NullValue,
                        caliperLog.BitDiameterMm,
                        caliperLog.FinalDepthM,
                        caliperLog.CasingVolumeL,
                        caliperLog.ImportedDate,
                    },
                    transaction,
                    cancellationToken: cancellationToken));

                // On an update the stored id wins, so the readings below
                // attach to the row that actually exists.
                var logId = await connection.ExecuteScalarAsync<string>(
                    new CommandDefinition(
                        findIdSql, new { caliperLog.DrillHoleId },
                        transaction, cancellationToken: cancellationToken))
                    ?? caliperLog.Id;

                caliperLog.Id = logId;

                await connection.ExecuteAsync(new CommandDefinition(
                    deleteReadingsSql, new { CaliperLogId = logId },
                    transaction, cancellationToken: cancellationToken));

                // Repeated depths are dropped here; see ToDataTable.
                var readings = CaliperReadingBulkCopy.ToDataTable(
                    caliperLog.Readings ?? new List<CaliperReading>(), logId);

                if (readings.Rows.Count > 0)
                {
                    // One bulk load instead of one INSERT per reading: a LAS
                    // can run to several thousand rows. Same rows, same
                    // transaction; see CaliperReadingBulkCopy.
                    await CaliperReadingBulkCopy.WriteAsync(
                        (SqlConnection)connection,
                        (SqlTransaction)transaction,
                        readings,
                        cancellationToken);
                }

                transaction.Commit();
            }
            catch
            {
                // Without this a failed insert would leave the delete standing
                // and the hole would come back with an empty log.
                transaction.Rollback();
                throw;
            }

            return await GetCaliperLogByDrillHoleIdAsync(caliperLog.DrillHoleId, cancellationToken)
                   ?? caliperLog;
        }

        public async Task<bool> DeleteCaliperLogByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            // The readings go with it through ON DELETE CASCADE.
            const string sql = @"
DELETE FROM dbo.HG_CaliperLog WHERE DrillHoleId = @DrillHoleId;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);

            var affected = await connection.ExecuteAsync(new CommandDefinition(
                sql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));

            return affected > 0;
        }
    }
}
