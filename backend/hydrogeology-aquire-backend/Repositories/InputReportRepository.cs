using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Repositories
{
    public class InputReportRepository : IInputReportRepository
    {
        private const string SelectColumns = @"
    Id, DrillHoleId,
    CementPlugTopM, ClayPlugTopM, GravelTopM,
    TopScreenRealisedM, BottomScreenRealisedM,
    DrillingStartDateTime, DrillingEndDateTime, FinalDepthM,
    CementPlugDensity, GelCementDensity, HeadCementDensity,
    CirculationVolumeM3, WaterQualityAfterCirculation,
    RefusalOrPenaltyCriteria, PenaltyLateDailyReport, RefusalPoorSetting,
        SupplyOfCementTon, AcceptanceDate, DeviationScreenM,
    LoggingPhase4Date, LoggingPhase4Spr, LoggingPhase4Dll3";

        private readonly ISqlConnectionFactory _connectionFactory;

        public InputReportRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<InputReport?> GetInputReportByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            var sql = $@"
                SELECT {SelectColumns}
                FROM    dbo.HG_InputReport
                WHERE   DrillHoleId = @DrillHoleId;

                SELECT  d.Id, d.InputReportId, d.Sequence, d.[Date], d.StartTime, d.EndTime,
                        d.DevelopmentType, d.PressureBar, d.ColumnDepthM, d.FlowRateM3h,
                        d.WaterQuality, d.EcMsCm, d.Ph, d.TemperatureC, d.DecenterM
                FROM    dbo.HG_InputReportDevelopment AS d
                JOIN    dbo.HG_InputReport            AS r ON r.Id = d.InputReportId
                WHERE   r.DrillHoleId = @DrillHoleId
                ORDER BY d.Sequence;

                SELECT  w.Id, w.InputReportId, w.Sequence, w.Task, w.[Date],
                        w.StartDateTime, w.EndDateTime
                FROM    dbo.HG_InputReportAdditionalWork AS w
                JOIN    dbo.HG_InputReport               AS r ON r.Id = w.InputReportId
                WHERE   r.DrillHoleId = @DrillHoleId
                ORDER BY w.Sequence;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var multi = await connection.QueryMultipleAsync(
                new CommandDefinition(sql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));

            var inputReport = (await multi.ReadAsync<InputReport>()).FirstOrDefault();
            var developments = (await multi.ReadAsync<InputReportDevelopment>()).ToList();
            var additionalWork = (await multi.ReadAsync<InputReportAdditionalWork>()).ToList();

            if (inputReport is null)
                return null;

            inputReport.Developments = developments;
            inputReport.AdditionalWork = additionalWork;

            return inputReport;
        }

        public async Task<InputReport> SaveInputReportAsync(
            InputReport inputReport,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(inputReport.DrillHoleId))
                throw new ArgumentException("DrillHoleId is required.", nameof(inputReport));

            if (string.IsNullOrWhiteSpace(inputReport.Id))
                inputReport.Id = Guid.NewGuid().ToString();

            const string upsertSql = @"
MERGE dbo.HG_InputReport AS t
USING (SELECT @DrillHoleId AS DrillHoleId) AS s
    ON t.DrillHoleId = s.DrillHoleId
WHEN MATCHED THEN UPDATE SET
    CementPlugTopM               = @CementPlugTopM,
    ClayPlugTopM                 = @ClayPlugTopM,
    GravelTopM                   = @GravelTopM,
    TopScreenRealisedM           = @TopScreenRealisedM,
    BottomScreenRealisedM        = @BottomScreenRealisedM,
    DrillingStartDateTime        = @DrillingStartDateTime,
    DrillingEndDateTime          = @DrillingEndDateTime,
    FinalDepthM                  = @FinalDepthM,
    CementPlugDensity            = @CementPlugDensity,
    GelCementDensity             = @GelCementDensity,
    HeadCementDensity            = @HeadCementDensity,
    CirculationVolumeM3          = @CirculationVolumeM3,
    WaterQualityAfterCirculation = @WaterQualityAfterCirculation,
    RefusalOrPenaltyCriteria     = @RefusalOrPenaltyCriteria,
    PenaltyLateDailyReport       = @PenaltyLateDailyReport,
    RefusalPoorSetting           = @RefusalPoorSetting,
    SupplyOfCementTon            = @SupplyOfCementTon,
    AcceptanceDate               = @AcceptanceDate,
        DeviationScreenM             = @DeviationScreenM,
    LoggingPhase4Date            = @LoggingPhase4Date,
    LoggingPhase4Spr             = @LoggingPhase4Spr,
    LoggingPhase4Dll3            = @LoggingPhase4Dll3,
    ModifiedDate                 = SYSUTCDATETIME()
WHEN NOT MATCHED THEN INSERT (
    Id, DrillHoleId,
    CementPlugTopM, ClayPlugTopM, GravelTopM,
    TopScreenRealisedM, BottomScreenRealisedM,
    DrillingStartDateTime, DrillingEndDateTime, FinalDepthM,
    CementPlugDensity, GelCementDensity, HeadCementDensity,
    CirculationVolumeM3, WaterQualityAfterCirculation,
    RefusalOrPenaltyCriteria, PenaltyLateDailyReport, RefusalPoorSetting,
    SupplyOfCementTon, AcceptanceDate, DeviationScreenM,
    LoggingPhase4Date, LoggingPhase4Spr, LoggingPhase4Dll3
) VALUES (
    @Id, @DrillHoleId,
    @CementPlugTopM, @ClayPlugTopM, @GravelTopM,
    @TopScreenRealisedM, @BottomScreenRealisedM,
    @DrillingStartDateTime, @DrillingEndDateTime, @FinalDepthM,
    @CementPlugDensity, @GelCementDensity, @HeadCementDensity,
    @CirculationVolumeM3, @WaterQualityAfterCirculation,
    @RefusalOrPenaltyCriteria, @PenaltyLateDailyReport, @RefusalPoorSetting,
    @SupplyOfCementTon, @AcceptanceDate, @DeviationScreenM,
    @LoggingPhase4Date, @LoggingPhase4Spr, @LoggingPhase4Dll3
);";

            const string findIdSql = @"
SELECT Id FROM dbo.HG_InputReport WHERE DrillHoleId = @DrillHoleId;";

            const string deleteDevelopmentsSql = @"
DELETE FROM dbo.HG_InputReportDevelopment WHERE InputReportId = @InputReportId;";

            const string insertDevelopmentSql = @"
INSERT INTO dbo.HG_InputReportDevelopment
    (Id, InputReportId, Sequence, [Date], StartTime, EndTime, DevelopmentType,
     PressureBar, ColumnDepthM, FlowRateM3h, WaterQuality, EcMsCm, Ph, TemperatureC, DecenterM)
VALUES
    (@Id, @InputReportId, @Sequence, @Date, @StartTime, @EndTime, @DevelopmentType,
     @PressureBar, @ColumnDepthM, @FlowRateM3h, @WaterQuality, @EcMsCm, @Ph, @TemperatureC, @DecenterM);";

            const string deleteWorkSql = @"
DELETE FROM dbo.HG_InputReportAdditionalWork WHERE InputReportId = @InputReportId;";

            const string insertWorkSql = @"
INSERT INTO dbo.HG_InputReportAdditionalWork
    (Id, InputReportId, Sequence, Task, [Date], StartDateTime, EndDateTime)
VALUES
    (@Id, @InputReportId, @Sequence, @Task, @Date, @StartDateTime, @EndDateTime);";

            var parameters = new
            {
                inputReport.Id,
                inputReport.DrillHoleId,
                inputReport.CementPlugTopM,
                inputReport.ClayPlugTopM,
                inputReport.GravelTopM,
                inputReport.TopScreenRealisedM,
                inputReport.BottomScreenRealisedM,
                inputReport.DrillingStartDateTime,
                inputReport.DrillingEndDateTime,
                inputReport.FinalDepthM,
                inputReport.CementPlugDensity,
                inputReport.GelCementDensity,
                inputReport.HeadCementDensity,
                inputReport.CirculationVolumeM3,
                WaterQualityAfterCirculation = inputReport.WaterQualityAfterCirculation ?? string.Empty,
                inputReport.RefusalOrPenaltyCriteria,
                inputReport.PenaltyLateDailyReport,
                inputReport.RefusalPoorSetting,
                inputReport.SupplyOfCementTon,
                inputReport.AcceptanceDate,
                inputReport.DeviationScreenM,
                inputReport.LoggingPhase4Date,
                inputReport.LoggingPhase4Spr,
                inputReport.LoggingPhase4Dll3,
            };

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var transaction = connection.BeginTransaction();

            try
            {
                await connection.ExecuteAsync(new CommandDefinition(
                    upsertSql, parameters, transaction, cancellationToken: cancellationToken));

                var reportId = await connection.ExecuteScalarAsync<string>(
                    new CommandDefinition(
                        findIdSql, new { inputReport.DrillHoleId },
                        transaction, cancellationToken: cancellationToken))
                    ?? inputReport.Id;

                inputReport.Id = reportId;

                await connection.ExecuteAsync(new CommandDefinition(
                    deleteDevelopmentsSql, new { InputReportId = reportId },
                    transaction, cancellationToken: cancellationToken));

                var developmentRows = (inputReport.Developments ?? new List<InputReportDevelopment>())
                    .Select((development, index) => new
                    {
                        Id = string.IsNullOrWhiteSpace(development.Id)
                            ? Guid.NewGuid().ToString()
                            : development.Id,
                        InputReportId = reportId,
                        Sequence = index + 1,
                        development.Date,
                        development.StartTime,
                        development.EndTime,
                        DevelopmentType = development.DevelopmentType ?? string.Empty,
                        development.PressureBar,
                        development.ColumnDepthM,
                        development.FlowRateM3h,
                        WaterQuality = development.WaterQuality ?? string.Empty,
                        development.EcMsCm,
                        development.Ph,
                        development.TemperatureC,
                        development.DecenterM,
                    })
                    .ToList();

                if (developmentRows.Count > 0)
                {
                    await connection.ExecuteAsync(new CommandDefinition(
                        insertDevelopmentSql, developmentRows, transaction,
                        cancellationToken: cancellationToken));
                }

                await connection.ExecuteAsync(new CommandDefinition(
                    deleteWorkSql, new { InputReportId = reportId },
                    transaction, cancellationToken: cancellationToken));

                var workRows = (inputReport.AdditionalWork ?? new List<InputReportAdditionalWork>())
                    .Select((work, index) => new
                    {
                        Id = string.IsNullOrWhiteSpace(work.Id)
                            ? Guid.NewGuid().ToString()
                            : work.Id,
                        InputReportId = reportId,
                        Sequence = index + 1,
                        Task = work.Task ?? string.Empty,
                        work.Date,
                        work.StartDateTime,
                        work.EndDateTime,
                    })
                    .ToList();

                if (workRows.Count > 0)
                {
                    await connection.ExecuteAsync(new CommandDefinition(
                        insertWorkSql, workRows, transaction,
                        cancellationToken: cancellationToken));
                }

                transaction.Commit();
            }
            catch
            {
                transaction.Rollback();
                throw;
            }

            return await GetInputReportByDrillHoleIdAsync(inputReport.DrillHoleId, cancellationToken)
                   ?? inputReport;
        }
    }
}
