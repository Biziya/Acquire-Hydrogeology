using hydrogeology_aquire_backend.Features.Airlift;
using hydrogeology_aquire_backend.Features.InputReport;
using hydrogeology_aquire_backend.Features.LogCompletion;


namespace hydrogeology_aquire_backend.Tests.Characterization.Fakes;

/// <summary>The larger report-shaped samples: airlift, input report and completion log.</summary>
internal static partial class Samples
{
    public const string AirliftReportId = "AL-001";

    public static AirliftReport AirliftReport(string airliftTypeId = "DOUBLE") => new()
    {
        Id = AirliftReportId,
        DrillHoleId = HoleId,
        Header = new AirliftHeader
        {
            AirliftTypeId = airliftTypeId,
            Date = "2024-04-05",
            WellId = "W-1",
            StickUpM = 0.6m,
            StaticLevelBeforeM = 12.3m,
            StaticLevelAfterM = 12.1m,
            ScreenTopM = 80m,
            ScreenBottomM = 110m,
            TheoreticalDepthM = 121m,
            HoleDepthBeforeM = 119.5m,
            HoleDepthAfterM = null,
            Casing = new AirliftPipe { Role = "casing", Type = "PVC", InsideDiameterMm = 141.2m },
            Screen = new AirliftPipe { Role = "screen", Type = "PVC slotted", InsideDiameterMm = null },
            AirColumn = new AirliftColumn { Kind = "air", IsUsed = true, Type = "steel", DiameterMm = 25m, DepthM = 60m },
            WaterColumn = new AirliftColumn { Kind = "water", IsUsed = false, Type = string.Empty, DiameterMm = null, DepthM = null },
            CompressorType = "XAS 186",
        },
        Steps = new List<AirliftStep>
        {
            new()
            {
                Id = "AS-1", AirliftReportId = AirliftReportId, Sequence = 1, Kind = "start", Label = "Start 1",
                FromTime = "08:00", PressureBar = 7.5m, TimeMinutes = 30, FlowRateM3h = 12.5m, AirFlowRateM3h = 300m,
                Ph = 7.2m, EcMsCm = 0.85m, TemperatureC = 9.5m, WaterQuality = "turbid", SampleNumber = "S-1", Observation = "sand",
            },
            new()
            {
                Id = "AS-2", AirliftReportId = AirliftReportId, Sequence = 2, Kind = "stop", Label = "Stop 1",
                FromTime = "08:30", PressureBar = null, TimeMinutes = null, FlowRateM3h = null, AirFlowRateM3h = null,
                Ph = null, EcMsCm = null, TemperatureC = null, WaterQuality = string.Empty, SampleNumber = string.Empty, Observation = string.Empty,
            },
        },
        Reception = new AirliftReception
        {
            FinalDepthM = 120m,
            ReceptionFlowRateM3h = 15m,
            WaterQuality = "clear",
            SprAfterDevelopment = "0.2",
            SupervisorId = 12,
            Supervisor = "Sara Lee",
            CompressorOperator = "Op One",
            Hydrogeologist = "Bat Erdene",
            HydrogeologistId = 11,
        },
    };

    public static List<AirliftReportSummary> AirliftSummaries() => new()
    {
        new() { Id = AirliftReportId, DrillHoleId = HoleId, HeaderDate = "2024-04-05", CreatedDate = Created, ModifiedDate = Modified },
        new() { Id = "AL-000", DrillHoleId = HoleId, HeaderDate = "2024-01-01", CreatedDate = Created, ModifiedDate = null },
    };

    public static InputReport InputReport() => new()
    {
        Id = "IR-001",
        DrillHoleId = HoleId,
        CementPlugTopM = 1.5m,
        ClayPlugTopM = 70m,
        GravelTopM = 75m,
        TopScreenRealisedM = 80.2m,
        BottomScreenRealisedM = 110.1m,
        DrillingStartDateTime = Created,
        DrillingEndDateTime = Modified,
        FinalDepthM = 121.4m,
        CementPlugDensity = 1.8m,
        GelCementDensity = null,
        HeadCementDensity = 1.9m,
        CirculationVolumeM3 = 22.5m,
        WaterQualityAfterCirculation = "clear",
        RefusalOrPenaltyCriteria = true,
        PenaltyLateDailyReport = false,
        RefusalPoorSetting = true,
        SupplyOfCementTon = 2.5m,
        AcceptanceDate = new DateTime(2024, 6, 7),
        DeviationScreenM = 0.3m,
        LoggingPhase4Date = null,
        LoggingPhase4Spr = 12.5m,
        LoggingPhase4Dll3 = 33m,
        Developments = new List<InputReportDevelopment>
        {
            new()
            {
                Id = "IRD-1", InputReportId = "IR-001", Sequence = 1, Date = new DateTime(2024, 4, 5),
                StartTime = new TimeSpan(8, 0, 0), EndTime = new TimeSpan(10, 30, 15), DevelopmentType = "airlift",
                PressureBar = 7m, ColumnDepthM = 60m, FlowRateM3h = 12m, WaterQuality = "turbid",
                EcMsCm = 0.9m, Ph = 7.1m, TemperatureC = 9m, DecenterM = null,
            },
        },
        AdditionalWork = new List<InputReportAdditionalWork>
        {
            new() { Id = "IRW-1", InputReportId = "IR-001", Sequence = 1, Task = "Pump test", Date = new DateTime(2024, 4, 6), StartDateTime = Created, EndDateTime = null },
        },
    };

    public static LogCompletion LogCompletion() => new()
    {
        Id = "LC-001",
        DrillHoleId = HoleId,
        StartDateTime = Created,
        EndDateTime = null,
        Rods = new List<LogCompletionRod>
        {
            new() { Id = "LCR-1", LogCompletionId = "LC-001", Sequence = 1, Length = 3.05m },
            new() { Id = "LCR-2", LogCompletionId = "LC-001", Sequence = 2, Length = 6.1m },
        },
        Entries = new List<LogCompletionEntry>
        {
            new()
            {
                Id = "LCE-1", LogCompletionId = "LC-001", Sequence = 1, FromDateTime = Created, DepthBottom = 120m,
                DepthTop = 75m, PhaseId = "PHASE_GRAVEL", Bags = 40m, WeightKg = 1000m, Comment = "gravel pack",
            },
            new()
            {
                Id = "LCE-2", LogCompletionId = "LC-001", Sequence = 2, FromDateTime = Modified, DepthBottom = null,
                DepthTop = null, PhaseId = null, Bags = null, WeightKg = null, Comment = string.Empty,
            },
        },
    };
}
