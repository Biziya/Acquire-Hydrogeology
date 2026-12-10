namespace hydrogeology_aquire_backend.Features.Airlift
{
    /// <summary>
    /// Maps between the nested <see cref="AirliftReport"/> model and the flat
    /// HG_AirliftReport / HG_AirliftStep rows.
    /// </summary>
    internal static class AirliftReportMapper
    {
        public sealed class EmployeeNameRow
        {
            public int Id { get; set; }
            public string FirstName { get; set; } = string.Empty;
            public string LastName { get; set; } = string.Empty;
        }

        /// <summary>
        /// Header and reception are flattened into the report table, so the
        /// projection reads into a flat row type and the nesting is rebuilt in
        /// <see cref="ToModel"/>.
        /// </summary>
        public sealed class AirliftReportRow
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

        /// <summary>"First Last", skipping blank parts.</summary>
        public static string FullName(EmployeeNameRow nameParts) =>
            string.Join(" ", new[] { nameParts.FirstName, nameParts.LastName }
                .Where(part => !string.IsNullOrWhiteSpace(part)).Select(part => part.Trim()));

        /// <summary>
        /// Parameters for <see cref="AirliftSql.Upsert"/>. The airlift type,
        /// water column and employee names have already been validated and
        /// resolved by the repository.
        /// </summary>
        public static object ToParameters(
            AirliftReport airliftReport,
            AirliftHeader header,
            AirliftReception reception,
            string? airliftTypeId,
            AirliftColumn? waterColumn,
            string? selectedSupervisorName,
            string? selectedHydrogeologistName)
        {
            return new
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
        }

        /// <summary>Rows for <see cref="AirliftSql.InsertStep"/>, in payload order.</summary>
        public static List<object> ToStepRows(List<AirliftStep>? steps, string reportId)
        {
            return (steps ?? new List<AirliftStep>())
                .Select((step, index) => (object)new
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
        }
    }
}
