using static hydrogeology_aquire_backend.Infrastructure.Enums;
using hydrogeology_aquire_backend.Features.Caliper;
using hydrogeology_aquire_backend.Features.CompletionInstruction;
using hydrogeology_aquire_backend.Features.Shared;
using hydrogeology_aquire_backend.Features.GeneralInfo;
using hydrogeology_aquire_backend.Features.LithologyLayer;
using hydrogeology_aquire_backend.Features.Project;
using hydrogeology_aquire_backend.Features.ReferenceData;
using hydrogeology_aquire_backend.Features.TubingInstruction;

namespace hydrogeology_aquire_backend.Tests.Characterization.Fakes;

/// <summary>
/// Fixed, fully populated model objects. Every property is set (some to null
/// on purpose) so a snapshot shows the whole serialized shape. Ids are not
/// GUID-shaped, because GUIDs in snapshots are scrubbed.
/// </summary>
internal static partial class Samples
{
    public const string HoleId = "DH-001";
    public const string OtherHoleId = "DH-002";
    public const string MissingHoleId = "DH-404";
    public const string ProjectId = "PRJ-1";

    public static readonly DateTime Created = new(2024, 3, 4, 5, 6, 7);
    public static readonly DateTime Modified = new(2024, 5, 6, 7, 8, 9);

    public static DrillHole DrillHole(string holeId = HoleId) => new()
    {
        HoleId = holeId,
        ProjectId = ProjectId,
        Prospect = "North",
        Tenement = null,
        MaxDepth = 152.5,
        StartDate = "2024-01-02",
        EndDate = null,
        Grid = "UTM48N",
        CoordinateSet = "SURVEY",
        X = 612345.12,
        Y = 4812345.67,
        Z = 1012.3,
        HolePurpose = "Water",
        SubPurpose = null,
        HoleStatus = "Completed",
    };

    public static Project Project() => new()
    {
        ProjectId = ProjectId,
        DrillHoles = new List<DrillHole> { DrillHole(), DrillHole(OtherHoleId) },
    };

    public static GeneralInfo GeneralInfo() => new()
    {
        Id = "GI-001",
        ProjectId = ProjectId,
        DrillHoleId = HoleId,
        ClientId = "CL-1",
        SubContractorId = "SC-1",
        HydrogeologistId = "11",
        SupervisorId = "12",
        RigId = "RIG-1",
        FinalDepthInstruction = 150.25m,
        DiameterId = "D-311",
        IsCoring = true,
        IsReaming = false,
        TopCoringDepth = 10.5m,
        BottomCoringDepth = 20.75m,
        ReamingDepthInstruction = null,
        ReamingDiameterId = null,
        NominalDiameterUpperCasing = 200m,
        IsCrossoverReducer = true,
        NominalDiameterLowerCasing = 150m,
        NumberOfCentraliser = 4,
        ThreadType = "TT-1",
        ScreenMaterialId = "SM-1",
        ScreenSlot = 0.75m,
        ClayPlugType = "CP-1",
        GravelSizeId = "GS-1",
        UpperCasingSupplierId = "SUP-1",
        CrossoverSupplierId = "SUP-2",
        LowerCasingSupplierId = "SUP-3",
        CentraliserSupplierId = "SUP-4",
        ScreenSupplierId = "SUP-5",
        BottomCapSupplierId = "SUP-6",
        HeadCapSupplierId = "SUP-7",
        ClaySupplierId = "SUP-8",
        GravelSupplierId = "SUP-9",
        CemenetSupplierId = "SUP-10",
        GelCementSupplierId = null,
        DrillHole = null,
    };

    public static List<LithologyLayer> LithologyLayers() => new()
    {
        new() { Id = "LL-1", DrillHoleId = HoleId, FromDepth = 0m, ToDepth = 12.5m, LithologyType = "Sand", Description = "Fine sand" },
        new() { Id = "LL-2", DrillHoleId = HoleId, FromDepth = 12.5m, ToDepth = 40m, LithologyType = "Clay", Description = null },
    };

    public static TubingInterval TubingInterval(string id, int? sequence, bool? centralizer) => new()
    {
        Id = id,
        DrillHoleId = HoleId,
        Length = 5.7m,
        Diameter = 160m,
        TotalLength = 11.4m,
        TubeTypeId = "CE-1",
        HasCentralizer = centralizer,
        CentralizerPosition = centralizer == true ? "middle" : null,
        Sequence = sequence,
        DrillHole = null,
    };

    public static TubingInstruction TubingInstruction(string holeId = HoleId) => new()
    {
        Id = "TI-" + holeId,
        DrillHoleId = holeId,
        Description = "Standard string",
        DiameterDn = 150m,
        DiameterOd = 160m,
        TemperatureControl = 12.5m,
        ScreenMaterial = "PVC",
        CentralizerCount = 3,
        GroundLevelDepth = 0m,
        TubingTopDepth = 0.5m,
        TubingBottomDepth = 120m,
        ScreenTopDepth = 80m,
        ScreenBottomDepth = 110m,
        GravelTopDepth = 75m,
        GravelBottomDepth = 120m,
        TotalDepth = 121m,
        WaterLevelDepth = null,
        CreatedDate = Created,
        ModifiedDate = Modified,
        DrillHole = null,
        Intervals = new List<TubingInterval>
        {
            TubingInterval("TV-1", 1, true),
            TubingInterval("TV-2", 2, false),
        },
    };

    public static CompletionInstruction CompletionInstruction() => new()
    {
        Id = "CI-001",
        DrillHoleId = HoleId,
        GroundLevelDepth = 0.25m,
        TubingBottomDepth = 120m,
        CreatedDate = Created,
        ModifiedDate = null,
        FillingMaterials = new List<FillingMaterial>
        {
            new() { Id = "FM-1", CompletionInstructionId = "CI-001", MaterialType = "gravel", FromDepth = 75m, ToDepth = 120m, NameMn = "Хайрга", NameEn = "Gravel" },
            new() { Id = "FM-2", CompletionInstructionId = "CI-001", MaterialType = "clay", FromDepth = null, ToDepth = 75m, NameMn = "Шавар", NameEn = "Clay" },
        },
        TubingIntervals = new List<TubingInterval> { TubingInterval("TV-1", 1, true) },
        DrillHole = null,
    };

    public static CaliperLog CaliperLog() => new()
    {
        Id = "CL-001",
        DrillHoleId = HoleId,
        FileName = "dh001.las",
        WellName = "DH-001",
        Company = "Acme Logging",
        Field = null,
        LasDate = "2024-02-03",
        CaliperCurve = "CAL",
        NullValue = -999.25m,
        BitDiameterMm = 311m,
        FinalDepthM = 120.5m,
        CasingVolumeL = 1234.5m,
        ImportedDate = Created,
        Readings = new List<CaliperReading>
        {
            new() { Id = "CR-1", CaliperLogId = "CL-001", Depth = 1.0m, Caliper = 320.5m, ImportedCaliper = 320.5m, IsFilled = false, IsEdited = false, IsSeed = true },
            new() { Id = "CR-2", CaliperLogId = "CL-001", Depth = 1.1m, Caliper = 330m, ImportedCaliper = null, IsFilled = true, IsEdited = true, IsSeed = false },
        },
    };

    public static ReferenceData ReferenceData() => new()
    {
        Clients = new() { new() { Id = "CL-1", Name = "Client One" } },
        SubContractors = new() { new() { Id = "SC-1", Name = "Drillers Ltd" } },
        Suppliers = new() { new() { Id = "SUP-1", Name = "Stuewa" } },
        Employees = new()
        {
            new() { Id = "11", FirstName = "Bat", LastName = "Erdene", Phone = "99112233", Email = "bat@example.test", DepartmentId = "3", Position = "Hydrogeologist" },
            new() { Id = "12", FirstName = "Sara", LastName = "Lee", Phone = null, Email = null, DepartmentId = null, Position = null },
        },
        Departments = new() { new() { Id = "3", Name = "Hydro" } },
        Rigs = new() { new() { Id = "RIG-1", Name = "Rig One" } },
        ScreenMaterials = new() { new() { Id = "SM-1", Name = "PVC" } },
        ScreenSlots = new() { new() { Id = "SS-1", Name = "0.75" } },
        GravelSizes = new() { new() { Id = "GS-1", Name = "2-4" } },
        ClayPlugTypes = new() { new() { Id = "CP-1", Name = "Bentonite" } },
        ThreadTypes = new() { new() { Id = "TT-1", Name = "Trapezoid" } },
        DrillingDiameters = new() { new() { Id = "D-311", Diameter = "12 1/4", DiameterMm = 311.15m, LitresPerMetre = 76.04m, Usage = "both" } },
        Diameters = new() { new() { Id = "DM-1", Label = "DN150", Value = "150", Unit = "mm", Type = "casing" } },
        CasingEquipments = new()
        {
            new() { Id = "CE-1", NameEn = "Upper casing", NameMn = "Дээд", CaseType = CasingCaseType.UpperCasing, Category = CasingCategory.Casing },
            new() { Id = "CE-2", NameEn = "Head cap", NameMn = "Толгой", CaseType = CasingCaseType.HeadCap, Category = CasingCategory.HeadCap },
        },
        CoordinateSystems = new() { new() { Id = "CS-1", Name = "UTM48N", CoordinateX = "E", CoordinateY = "N", CoordinateZ = null } },
        HoleTypes = new() { new() { Id = "HT-1", Name = "Production", Purpose = null } },
        CompletionPhases = new() { new() { Id = "PHASE_CLAY", Name = "Clay", Category = "Filling", KgPerBag = 25m, SortOrder = 1 } },
        TubingSizes = new() { new() { Id = "TS-1", NominalDn = 150m, InsideMm = 141.2m, OutsideMm = null, SortOrder = 1 } },
        CasingLengths = new() { new() { Id = "CLN-1", Supplier = "KNK", LengthM = 5.73m, Kind = "casing", SortOrder = null } },
    };
}
