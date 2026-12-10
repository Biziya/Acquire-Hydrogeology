using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Repositories
{
    public class AirliftRepository : IAirliftRepository
    {
        /// <summary>
        /// Header and reception are flattened into the report table, so the
        /// projection reads into a flat row type and the nesting is rebuilt in
        /// <see cref="ToModel"/>.
        /// </summary>
        private sealed class EmployeeNameRow
        {
            public string FirstName { get; set; } = string.Empty;
            public string LastName { get; set; } = string.Empty;
        }

        private sealed class AirliftReportRow
        {
            public string Id { get; set; } = string.Empty;
            public string DrillHoleId { get; set; } = string.Empty;

            public string AirliftTypeId { get; set; } = "DOUBLE";
            public string HeaderDate { get; set; } = string.Empty;
            public string HeaderWellId { get; set; } = string.Empty;

            public decimal? HeaderStickUpM { get; set; }
            public decimal? HeaderStaticLevelBeforeM { get; set; }
            public decimal? HeaderStaticLevelAfterM { get; set; }
            public decimal? HeaderScreenTopM { get; set; }
            public decimal? HeaderScreenBottomM { get; set; }
            public decimal? HeaderTheoreticalDepthM { get; set; }
            public decimal? HeaderHoleDepthBeforeM { get; set; }
            public decimal? HeaderHoleDepthAfterM { get; set; }

            public string HeaderCasingType { get; set; } = string.Empty;
            public decimal? HeaderCasingInsideDiameterMm { get; set; }
            public string HeaderScreenType { get; set; } = string.Empty;
            public decimal? HeaderScreenInsideDiameterMm { get; set; }

            public bool HeaderAirColumnIsUsed { get; set; }
            public string HeaderAirColumnType { get; set; } = string.Empty;
            public decimal? HeaderAirColumnDiameterMm { get; set; }
            public decimal? HeaderAirColumnDepthM { get; set; }

            public bool HeaderWaterColumnIsUsed { get; set; }
            public string HeaderWaterColumnType { get; set; } = string.Empty;
            public decimal? HeaderWaterColumnDiameterMm { get; set; }
            public decimal? HeaderWaterColumnDepthM { get; set; }

            public string HeaderCompressorType { get; set; } = string.Empty;

            public decimal? ReceptionFinalDepthM { get; set; }
            public decimal? ReceptionFlowRateM3h { get; set; }
            public string ReceptionWaterQuality { get; set; } = string.Empty;
            public string ReceptionSprAfterDevelopment { get; set; } = string.Empty;
            public string ReceptionSupervisor { get; set; } = string.Empty;
            public int? ReceptionSupervisorId { get; set; }
            public string ReceptionCompressorOperator { get; set; } = string.Empty;
            public string ReceptionHydrogeologist { get; set; } = string.Empty;
            public int? ReceptionHydrogeologistId { get; set; }

            public AirliftReport ToModel() => new()
            {
                Id = Id,
                DrillHoleId = DrillHoleId,
                Header = new AirliftHeader
                {
                    AirliftTypeId = AirliftTypeId,
                    Date = HeaderDate,
                    WellId = HeaderWellId,
                    StickUpM = HeaderStickUpM,
                    StaticLevelBeforeM = HeaderStaticLevelBeforeM,
                    StaticLevelAfterM = HeaderStaticLevelAfterM,
                    ScreenTopM = HeaderScreenTopM,
                    ScreenBottomM = HeaderScreenBottomM,
                    TheoreticalDepthM = HeaderTheoreticalDepthM,
                    HoleDepthBeforeM = HeaderHoleDepthBeforeM,
                    HoleDepthAfterM = HeaderHoleDepthAfterM,
                    Casing = new AirliftPipe
                    {
                        Role = "casing",
                        Type = HeaderCasingType,
                        InsideDiameterMm = HeaderCasingInsideDiameterMm,
                    },
                    Screen = new AirliftPipe
                    {
                        Role = "screen",
                        Type = HeaderScreenType,
                        InsideDiameterMm = HeaderScreenInsideDiameterMm,
                    },
                    AirColumn = new AirliftColumn
                    {
                        Kind = "air",
                        IsUsed = HeaderAirColumnIsUsed,
                        Type = HeaderAirColumnType,
                        DiameterMm = HeaderAirColumnDiameterMm,
                        DepthM = HeaderAirColumnDepthM,
                    },
                    WaterColumn = new AirliftColumn
                    {
                        Kind = "water",
                        IsUsed = HeaderWaterColumnIsUsed,
                        Type = HeaderWaterColumnType,
                        DiameterMm = HeaderWaterColumnDiameterMm,
                        DepthM = HeaderWaterColumnDepthM,
                    },
                    CompressorType = HeaderCompressorType,
                },
                Reception = new AirliftReception
                {
                    FinalDepthM = ReceptionFinalDepthM,
                    ReceptionFlowRateM3h = ReceptionFlowRateM3h,
                    WaterQuality = ReceptionWaterQuality,
                    SprAfterDevelopment = ReceptionSprAfterDevelopment,
                    Supervisor = ReceptionSupervisor,
                    SupervisorId = ReceptionSupervisorId,
                    CompressorOperator = ReceptionCompressorOperator,
                    Hydrogeologist = ReceptionHydrogeologist,
                    HydrogeologistId = ReceptionHydrogeologistId,
                },
            };
        }

        private const string SelectColumns = @"Id, DrillHoleId, AirliftTypeId,
                                            HeaderDate, HeaderWellId, HeaderStickUpM,
                                            HeaderStaticLevelBeforeM, HeaderStaticLevelAfterM,
                                            HeaderScreenTopM, HeaderScreenBottomM, HeaderTheoreticalDepthM,
                                            HeaderHoleDepthBeforeM, HeaderHoleDepthAfterM,
                                            HeaderCasingType, HeaderCasingInsideDiameterMm,
                                            HeaderScreenType, HeaderScreenInsideDiameterMm,
                                            HeaderAirColumnIsUsed, HeaderAirColumnType,
                                            HeaderAirColumnDiameterMm, HeaderAirColumnDepthM,
                                            HeaderWaterColumnIsUsed, HeaderWaterColumnType,
                                            HeaderWaterColumnDiameterMm, HeaderWaterColumnDepthM,
                                            HeaderCompressorType,
                                            ReceptionFinalDepthM, ReceptionFlowRateM3h, ReceptionWaterQuality,
                                            ReceptionSprAfterDevelopment, ReceptionSupervisor, ReceptionSupervisorId,
                                            ReceptionCompressorOperator, ReceptionHydrogeologist, ReceptionHydrogeologistId";

        private readonly ISqlConnectionFactory _connectionFactory;

        public AirliftRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<IReadOnlyList<AirliftReportSummary>> ListAirliftReportsByDrillHoleIdAsync(
            string drillHoleId, CancellationToken cancellationToken = default)
        {
            const string sql = @"
SELECT Id, DrillHoleId, HeaderDate, CreatedDate, ModifiedDate
FROM dbo.HG_AirliftReport
WHERE DrillHoleId = @DrillHoleId
ORDER BY HeaderDate DESC, CreatedDate DESC, Id DESC;";
            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            var rows = await connection.QueryAsync<AirliftReportSummary>(
                new CommandDefinition(sql, new { DrillHoleId = drillHoleId },
                    cancellationToken: cancellationToken));
            return rows.ToList();
        }

        public async Task<AirliftReport?> GetAirliftReportByIdAsync(
            string reportId, CancellationToken cancellationToken = default)
        {
            var sql = $@"SELECT {SelectColumns}
FROM dbo.HG_AirliftReport WHERE Id = @Id;

SELECT Id, AirliftReportId, Sequence, Kind, Label, FromTime,
       PressureBar, TimeMinutes, FlowRateM3h, AirFlowRateM3h,
       Ph, EcMsCm, TemperatureC,
       WaterQuality, SampleNumber, Observation
FROM dbo.HG_AirliftStep WHERE AirliftReportId = @Id
ORDER BY Sequence;";
            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var multi = await connection.QueryMultipleAsync(
                new CommandDefinition(sql, new { Id = reportId }, cancellationToken: cancellationToken));
            var row = (await multi.ReadAsync<AirliftReportRow>()).FirstOrDefault();
            var steps = (await multi.ReadAsync<AirliftStep>()).ToList();
            if (row is null) return null;
            var report = row.ToModel();
            report.Steps = steps;
            return report;
        }

        public async Task<AirliftReport?> GetAirliftReportByDrillHoleIdAsync(
            string drillHoleId, CancellationToken cancellationToken = default)
        {
            // Compatibility for other existing pages: the latest session only.
            var sessions = await ListAirliftReportsByDrillHoleIdAsync(drillHoleId, cancellationToken);
            return sessions.Count == 0
                ? null
                : await GetAirliftReportByIdAsync(sessions[0].Id, cancellationToken);
        }

        /// <summary>
        /// Delete only the requested report for the specified hole. All writes are in
        /// one transaction; Input Report tables are intentionally untouched.
        /// </summary>
        public async Task<bool> DeleteAirliftReportAsync(
            string reportId, string drillHoleId, CancellationToken cancellationToken = default)
        {
            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var transaction = connection.BeginTransaction();
            try
            {
                const string lockSql = @"
SELECT Id FROM dbo.HG_AirliftReport WITH (UPDLOCK, HOLDLOCK)
WHERE Id = @ReportId AND DrillHoleId = @DrillHoleId;";
                var found = await connection.QuerySingleOrDefaultAsync<string>(
                    new CommandDefinition(lockSql, new { ReportId = reportId, DrillHoleId = drillHoleId },
                        transaction, cancellationToken: cancellationToken));
                if (found is null)
                {
                    transaction.Rollback();
                    return false;
                }

                await connection.ExecuteAsync(new CommandDefinition(
                    "DELETE FROM dbo.HG_AirliftStep WHERE AirliftReportId = @ReportId;",
                    new { ReportId = reportId }, transaction, cancellationToken: cancellationToken));
                var deleted = await connection.ExecuteAsync(new CommandDefinition(
                    "DELETE FROM dbo.HG_AirliftReport WHERE Id = @ReportId AND DrillHoleId = @DrillHoleId;",
                    new { ReportId = reportId, DrillHoleId = drillHoleId }, transaction,
                    cancellationToken: cancellationToken));
                if (deleted != 1)
                    throw new InvalidOperationException("The selected Airlift session could not be deleted.");

                transaction.Commit();
                return true;
            }
            catch
            {
                transaction.Rollback();
                throw;
            }
        }

        public async Task<AirliftReport> SaveAirliftReportAsync(
            AirliftReport airliftReport,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(airliftReport.DrillHoleId))
                throw new ArgumentException("DrillHoleId is required.", nameof(airliftReport));

            if (string.IsNullOrWhiteSpace(airliftReport.Id))
                airliftReport.Id = Guid.NewGuid().ToString();

            const string upsertSql = @"
MERGE dbo.HG_AirliftReport AS t
USING (SELECT @Id AS Id) AS s
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    AirliftTypeId                 = @AirliftTypeId,
    HeaderDate                   = @HeaderDate,
    HeaderWellId                 = @HeaderWellId,
    HeaderStickUpM               = @HeaderStickUpM,
    HeaderStaticLevelBeforeM     = @HeaderStaticLevelBeforeM,
    HeaderStaticLevelAfterM      = @HeaderStaticLevelAfterM,
    HeaderScreenTopM             = @HeaderScreenTopM,
    HeaderScreenBottomM          = @HeaderScreenBottomM,
    HeaderTheoreticalDepthM      = @HeaderTheoreticalDepthM,
    HeaderHoleDepthBeforeM       = @HeaderHoleDepthBeforeM,
    HeaderHoleDepthAfterM        = @HeaderHoleDepthAfterM,
    HeaderCasingType             = @HeaderCasingType,
    HeaderCasingInsideDiameterMm = @HeaderCasingInsideDiameterMm,
    HeaderScreenType             = @HeaderScreenType,
    HeaderScreenInsideDiameterMm = @HeaderScreenInsideDiameterMm,
    HeaderAirColumnIsUsed        = @HeaderAirColumnIsUsed,
    HeaderAirColumnType          = @HeaderAirColumnType,
    HeaderAirColumnDiameterMm    = @HeaderAirColumnDiameterMm,
    HeaderAirColumnDepthM        = @HeaderAirColumnDepthM,
    HeaderWaterColumnIsUsed      = @HeaderWaterColumnIsUsed,
    HeaderWaterColumnType        = @HeaderWaterColumnType,
    HeaderWaterColumnDiameterMm  = @HeaderWaterColumnDiameterMm,
    HeaderWaterColumnDepthM      = @HeaderWaterColumnDepthM,
    HeaderCompressorType         = @HeaderCompressorType,
    ReceptionFinalDepthM         = @ReceptionFinalDepthM,
    ReceptionFlowRateM3h         = @ReceptionFlowRateM3h,
    ReceptionWaterQuality        = @ReceptionWaterQuality,
    ReceptionSprAfterDevelopment = @ReceptionSprAfterDevelopment,
    ReceptionSupervisor          = @ReceptionSupervisor,
    ReceptionSupervisorId        = @ReceptionSupervisorId,
    ReceptionCompressorOperator  = @ReceptionCompressorOperator,
    ReceptionHydrogeologist      = @ReceptionHydrogeologist,
    ReceptionHydrogeologistId    = @ReceptionHydrogeologistId,
    ModifiedDate                 = SYSUTCDATETIME()
WHEN NOT MATCHED THEN INSERT (
    Id, DrillHoleId, AirliftTypeId,
    HeaderDate, HeaderWellId, HeaderStickUpM,
    HeaderStaticLevelBeforeM, HeaderStaticLevelAfterM,
    HeaderScreenTopM, HeaderScreenBottomM, HeaderTheoreticalDepthM,
    HeaderHoleDepthBeforeM, HeaderHoleDepthAfterM,
    HeaderCasingType, HeaderCasingInsideDiameterMm,
    HeaderScreenType, HeaderScreenInsideDiameterMm,
    HeaderAirColumnIsUsed, HeaderAirColumnType,
    HeaderAirColumnDiameterMm, HeaderAirColumnDepthM,
    HeaderWaterColumnIsUsed, HeaderWaterColumnType,
    HeaderWaterColumnDiameterMm, HeaderWaterColumnDepthM,
    HeaderCompressorType,
    ReceptionFinalDepthM, ReceptionFlowRateM3h, ReceptionWaterQuality,
    ReceptionSprAfterDevelopment, ReceptionSupervisor, ReceptionSupervisorId,
    ReceptionCompressorOperator, ReceptionHydrogeologist, ReceptionHydrogeologistId
) VALUES (
    @Id, @DrillHoleId, @AirliftTypeId,
    @HeaderDate, @HeaderWellId, @HeaderStickUpM,
    @HeaderStaticLevelBeforeM, @HeaderStaticLevelAfterM,
    @HeaderScreenTopM, @HeaderScreenBottomM, @HeaderTheoreticalDepthM,
    @HeaderHoleDepthBeforeM, @HeaderHoleDepthAfterM,
    @HeaderCasingType, @HeaderCasingInsideDiameterMm,
    @HeaderScreenType, @HeaderScreenInsideDiameterMm,
    @HeaderAirColumnIsUsed, @HeaderAirColumnType,
    @HeaderAirColumnDiameterMm, @HeaderAirColumnDepthM,
    @HeaderWaterColumnIsUsed, @HeaderWaterColumnType,
    @HeaderWaterColumnDiameterMm, @HeaderWaterColumnDepthM,
    @HeaderCompressorType,
    @ReceptionFinalDepthM, @ReceptionFlowRateM3h, @ReceptionWaterQuality,
    @ReceptionSprAfterDevelopment, @ReceptionSupervisor, @ReceptionSupervisorId,
    @ReceptionCompressorOperator, @ReceptionHydrogeologist, @ReceptionHydrogeologistId
);";

            const string existingHoleSql = @"
SELECT DrillHoleId FROM dbo.HG_AirliftReport WITH (UPDLOCK, HOLDLOCK)
WHERE Id = @Id;";

            const string deleteStepsSql = @"
DELETE FROM dbo.HG_AirliftStep WHERE AirliftReportId = @AirliftReportId;";

            const string insertStepSql = @"
INSERT INTO dbo.HG_AirliftStep
    (Id, AirliftReportId, Sequence, Kind, Label, FromTime,
     PressureBar, TimeMinutes, FlowRateM3h, AirFlowRateM3h,
     Ph, EcMsCm, TemperatureC,
     WaterQuality, SampleNumber, Observation)
VALUES
    (@Id, @AirliftReportId, @Sequence, @Kind, @Label, @FromTime,
     @PressureBar, @TimeMinutes, @FlowRateM3h, @AirFlowRateM3h,
     @Ph, @EcMsCm, @TemperatureC,
     @WaterQuality, @SampleNumber, @Observation);";

            var header = airliftReport.Header ?? new AirliftHeader();
            var reception = airliftReport.Reception ?? new AirliftReception();

            // Validate the persisted session type. Never silently turn an unknown value
            // into DOUBLE: that would hide a broken client/server mapping.
            var airliftTypeId = header.AirliftTypeId?.Trim().ToUpperInvariant();
            if (airliftTypeId != "SINGLE" && airliftTypeId != "DOUBLE")
                throw new ArgumentException("AirliftTypeId must be SINGLE or DOUBLE.", nameof(airliftReport));

            // Enforce the business rule on the server even for direct API calls.
            var waterColumn = airliftTypeId == "SINGLE"
                ? new AirliftColumn { Kind = "water", IsUsed = false, Type = string.Empty,
                    DiameterMm = null, DepthM = null }
                : header.WaterColumn;


            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var transaction = connection.BeginTransaction();

            // Verify Employee IDs against the database; do not trust client-supplied names.
            // Unmatched legacy text stays untouched while its FK remains NULL.
            async Task<string?> ResolveEmployeeName(int? employeeId)
            {
                if (!employeeId.HasValue) return null;
                const string employeeSql = @"SELECT FirstName, LastName
FROM dbo.HG_REF_Employee WHERE Id = @Id;";
                var nameParts = await connection.QuerySingleOrDefaultAsync<EmployeeNameRow>(
                    new CommandDefinition(employeeSql, new { Id = employeeId.Value }, transaction,
                        cancellationToken: cancellationToken));
                if (nameParts is null)
                    throw new ArgumentException($"Unknown Employee ID: {employeeId.Value}");
                return string.Join(" ", new[] { nameParts.FirstName, nameParts.LastName }
                    .Where(part => !string.IsNullOrWhiteSpace(part)).Select(part => part.Trim()));
            }

            string? selectedSupervisorName;
            string? selectedHydrogeologistName;
            try
            {
                selectedSupervisorName = await ResolveEmployeeName(reception.SupervisorId);
                selectedHydrogeologistName = await ResolveEmployeeName(reception.HydrogeologistId);
            }
            catch
            {
                transaction.Rollback();
                throw;
            }

            var parameters = new
            {
                airliftReport.Id,
                airliftReport.DrillHoleId,

                AirliftTypeId = airliftTypeId,
                HeaderDate = header.Date ?? string.Empty,
                HeaderWellId = header.WellId ?? string.Empty,
                HeaderStickUpM = header.StickUpM,
                HeaderStaticLevelBeforeM = header.StaticLevelBeforeM,
                HeaderStaticLevelAfterM = header.StaticLevelAfterM,
                HeaderScreenTopM = header.ScreenTopM,
                HeaderScreenBottomM = header.ScreenBottomM,
                HeaderTheoreticalDepthM = header.TheoreticalDepthM,
                HeaderHoleDepthBeforeM = header.HoleDepthBeforeM,
                HeaderHoleDepthAfterM = header.HoleDepthAfterM,

                HeaderCasingType = header.Casing?.Type ?? string.Empty,
                HeaderCasingInsideDiameterMm = header.Casing?.InsideDiameterMm,
                HeaderScreenType = header.Screen?.Type ?? string.Empty,
                HeaderScreenInsideDiameterMm = header.Screen?.InsideDiameterMm,

                HeaderAirColumnIsUsed = header.AirColumn?.IsUsed ?? false,
                HeaderAirColumnType = header.AirColumn?.Type ?? string.Empty,
                HeaderAirColumnDiameterMm = header.AirColumn?.DiameterMm,
                HeaderAirColumnDepthM = header.AirColumn?.DepthM,

                HeaderWaterColumnIsUsed = waterColumn?.IsUsed ?? false,
                HeaderWaterColumnType = waterColumn?.Type ?? string.Empty,
                HeaderWaterColumnDiameterMm = waterColumn?.DiameterMm,
                HeaderWaterColumnDepthM = waterColumn?.DepthM,

                HeaderCompressorType = header.CompressorType ?? string.Empty,

                ReceptionFinalDepthM = reception.FinalDepthM,
                ReceptionFlowRateM3h = reception.ReceptionFlowRateM3h,
                ReceptionWaterQuality = reception.WaterQuality ?? string.Empty,
                ReceptionSprAfterDevelopment = reception.SprAfterDevelopment ?? string.Empty,
                ReceptionSupervisor = selectedSupervisorName ?? (reception.Supervisor ?? string.Empty),
                ReceptionSupervisorId = reception.SupervisorId,
                ReceptionCompressorOperator = reception.CompressorOperator ?? string.Empty,
                ReceptionHydrogeologist = selectedHydrogeologistName ?? (reception.Hydrogeologist ?? string.Empty),
                ReceptionHydrogeologistId = reception.HydrogeologistId,
            };

            try
            {
                var existingHoleId = await connection.ExecuteScalarAsync<string?>(
                    new CommandDefinition(existingHoleSql, new { airliftReport.Id }, transaction,
                        cancellationToken: cancellationToken));
                if (existingHoleId is not null &&
                    !string.Equals(existingHoleId, airliftReport.DrillHoleId, StringComparison.Ordinal))
                {
                    throw new ArgumentException("This Airlift Id belongs to another drillhole.");
                }

                await connection.ExecuteAsync(new CommandDefinition(
                    upsertSql, parameters, transaction, cancellationToken: cancellationToken));

                var reportId = airliftReport.Id;

                await connection.ExecuteAsync(new CommandDefinition(
                    deleteStepsSql, new { AirliftReportId = reportId },
                    transaction, cancellationToken: cancellationToken));

                var stepRows = (airliftReport.Steps ?? new List<AirliftStep>())
                    .Select((step, index) => new
                    {
                        Id = string.IsNullOrWhiteSpace(step.Id)
                            ? Guid.NewGuid().ToString()
                            : step.Id,
                        AirliftReportId = reportId,
                        Sequence = step.Sequence > 0 ? step.Sequence : index + 1,
                        Kind = string.IsNullOrWhiteSpace(step.Kind) ? "start" : step.Kind,
                        Label = step.Label ?? string.Empty,
                        FromTime = step.FromTime ?? string.Empty,
                        step.PressureBar,
                        step.TimeMinutes,
                        step.FlowRateM3h,
                        step.AirFlowRateM3h,
                        step.Ph,
                        step.EcMsCm,
                        step.TemperatureC,
                        WaterQuality = step.WaterQuality ?? string.Empty,
                        SampleNumber = step.SampleNumber ?? string.Empty,
                        Observation = step.Observation ?? string.Empty,
                    })
                    .ToList();

                if (stepRows.Count > 0)
                {
                    await connection.ExecuteAsync(new CommandDefinition(
                        insertStepSql, stepRows, transaction,
                        cancellationToken: cancellationToken));
                }

                transaction.Commit();
            }
            catch
            {
                transaction.Rollback();
                throw;
            }

            return await GetAirliftReportByIdAsync(airliftReport.Id, cancellationToken)
                   ?? airliftReport;
        }
    }
}
