/*==============================================================================
  Hydrogeology Acquire - Reference data + sample data seed
  Run AFTER 01_CreateTables.sql.

  Values are taken from Data/MockData.cs so the API returns the same payloads
  it returned while backed by mock data.

  Every statement is an idempotent MERGE-style upsert - safe to re-run.
  The N'' prefix matters: Mongolian text will corrupt without it.
==============================================================================*/

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

BEGIN TRANSACTION;

/*------------------------------------------------------------------ Department */
MERGE dbo.HG_Department AS t
USING (VALUES (N'1', N'Geology')) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*-------------------------------------------------------------------- Employee */
-- NOTE: MockData.GetMockEmployees() gives BOTH employees Id = "1". That is a
-- bug in the mock data; the supervisor is given Id = "2" here.
MERGE dbo.HG_Employee AS t
USING (VALUES
    (N'1', N'Garamkhand Kh', N'1', N'Hydrogeologist'),
    (N'2', N'Altangerel A',  N'1', N'Supervisor')
) AS s (Id, Name, DepartmentId, Position)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.Name = s.Name, t.DepartmentId = s.DepartmentId, t.Position = s.Position
WHEN NOT MATCHED THEN INSERT (Id, Name, DepartmentId, Position)
    VALUES (s.Id, s.Name, s.DepartmentId, s.Position);

/*---------------------------------------------------------------------- Client */
MERGE dbo.HG_Client AS t
USING (VALUES (N'1', N'BE'), (N'2', N'BE2')) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*--------------------------------------------------------------- SubContractor */
MERGE dbo.HG_SubContractor AS t
USING (VALUES (N'1', N'Ordgeo LLC'), (N'2', N'Ordgeo2 LLC')) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*-------------------------------------------------------------------- Supplier */
MERGE dbo.HG_Supplier AS t
USING (VALUES
    (N'1', N'KNK'),
    (N'2', N'Stuwa'),
    (N'3', N'Acid resistant'),
    (N'4', N'Ordgeo')
) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*------------------------------------------------------------------------- Rig */
MERGE dbo.HG_Rig AS t
USING (VALUES (N'1', N'P08'), (N'2', N'P10'), (N'3', N'P18')) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*-------------------------------------------------------------------- Material */
MERGE dbo.HG_Material AS t
USING (VALUES (N'1', N'SS'), (N'2', N'PVC')) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*-------------------------------------------------------------- ScreenMaterial */
MERGE dbo.HG_ScreenMaterial AS t
USING (VALUES
    (N'1', N'SS'),
    (N'2', N'PVC'),
    (N'3', N'Acid resistant steel')
) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*------------------------------------------------------------------ ScreenSlot */
MERGE dbo.HG_ScreenSlot AS t
USING (VALUES
    (N'1', N'0.50'), (N'2', N'0.75'), (N'3', N'1.00'), (N'4', N'1.50')
) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*------------------------------------------------------------------ GravelSize */
MERGE dbo.HG_GravelSize AS t
USING (VALUES
    (N'1', N'1.0 - 2.0'), (N'2', N'2.0 - 3.15'), (N'3', N'3.15 - 5.6')
) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*---------------------------------------------------------------- ClayPlugType */
MERGE dbo.HG_ClayPlugType AS t
USING (VALUES
    (N'1', N'Dantonit'), (N'2', N'Bentonite pellets'), (N'3', N'Clay powder')
) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*------------------------------------------------------------------ ThreadType */
MERGE dbo.HG_ThreadType AS t
USING (VALUES
    (N'1', N'trapezoidal flush'), (N'2', N'square flush'), (N'3', N'rounded')
) AS s (Id, Name)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name
WHEN NOT MATCHED THEN INSERT (Id, Name) VALUES (s.Id, s.Name);

/*------------------------------------------------------------ DrillingDiameter */
MERGE dbo.HG_DrillingDiameter AS t
USING (VALUES
    (N'1', N'4 3/4'), (N'2', N'6 3/4'), (N'3', N'8 1/2'), (N'4', N'12 1/4')
) AS s (Id, Diameter)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Diameter = s.Diameter
WHEN NOT MATCHED THEN INSERT (Id, Diameter) VALUES (s.Id, s.Diameter);

/*-------------------------------------------------------------------- Diameter */
MERGE dbo.HG_Diameter AS t
USING (VALUES
    (N'1', N'4 3/4"',  N'4.75',  N'inch', N'drilling'),
    (N'2', N'6 3/4"',  N'6.75',  N'inch', N'drilling'),
    (N'3', N'8 1/2"',  N'8.5',   N'inch', N'drilling'),
    (N'4', N'12 1/4"', N'12.25', N'inch', N'drilling'),
    (N'5', N'DN 100',  N'100',   N'mm',   N'casing'),
    (N'6', N'DN 125',  N'125',   N'mm',   N'casing')
) AS s (Id, Label, Value, Unit, Type)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.Label = s.Label, t.Value = s.Value, t.Unit = s.Unit, t.Type = s.Type
WHEN NOT MATCHED THEN INSERT (Id, Label, Value, Unit, Type)
    VALUES (s.Id, s.Label, s.Value, s.Unit, s.Type);

/*------------------------------------------------------------- CasingEquipment */
-- CaseType: 1=UpperCasing 2=Crossover 3=LowerCasing 4=Centraliser 5=Screen
-- Category: 1=Casing 2=Screen 3=Centraliser 4=Crossover
MERGE dbo.HG_CasingEquipment AS t
USING (VALUES
    (N'1', N'Upper casing', N'Дээд яндан',       1, 1),
    (N'2', N'Crossover',    N'Шилжүүлэг',        2, 4),
    (N'3', N'Lower casing', N'Доод яндан',       3, 1),
    (N'4', N'Centraliser',  N'Төвлөрүүлэгч',     4, 3),
    (N'5', N'Screen',       N'Шүүлтүүр',         5, 2)
) AS s (Id, NameEn, NameMn, CaseType, Category)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.NameEn = s.NameEn, t.NameMn = s.NameMn,
    t.CaseType = s.CaseType, t.Category = s.Category
WHEN NOT MATCHED THEN INSERT (Id, NameEn, NameMn, CaseType, Category)
    VALUES (s.Id, s.NameEn, s.NameMn, s.CaseType, s.Category);

/*------------------------------------------------------------ CoordinateSystem */
MERGE dbo.HG_CoordinateSystem AS t
USING (VALUES
    (N'1',          N'WGS84 49N', N'421171.5',   N'4893664.18',   N'710.64'),
    (N'EPSG:4326',  N'WGS 84',    N'421,171.50', N'4,893,664.18', N'710.64')
) AS s (Id, Name, CoordinateX, CoordinateY, CoordinateZ)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.Name = s.Name, t.CoordinateX = s.CoordinateX,
    t.CoordinateY = s.CoordinateY, t.CoordinateZ = s.CoordinateZ
WHEN NOT MATCHED THEN INSERT (Id, Name, CoordinateX, CoordinateY, CoordinateZ)
    VALUES (s.Id, s.Name, s.CoordinateX, s.CoordinateY, s.CoordinateZ);

/*-------------------------------------------------------------------- HoleType */
MERGE dbo.HG_HoleType AS t
USING (VALUES
    (N'TypeA', N'Technology',  N'Injector'),
    (N'TypeB', N'Exploration', N'Monitoring')
) AS s (Id, Name, Purpose)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name, t.Purpose = s.Purpose
WHEN NOT MATCHED THEN INSERT (Id, Name, Purpose)
    VALUES (s.Id, s.Name, s.Purpose);

COMMIT TRANSACTION;
GO

PRINT N'Reference data seeded.';
GO


/*==============================================================================
  SAMPLE PROJECT DATA
  Mirrors MockData so the endpoints return something immediately.
  Delete this whole section for a clean production install.
==============================================================================*/

BEGIN TRANSACTION;

/*--------------------------------------------------------------------- Project */
MERGE dbo.HG_Project AS t
USING (VALUES
    (N'IZO_459_065_49', N'IZO_459_065_49', CAST(N'2026-08-17' AS DATE))
) AS s (ProjectId, ProjectName, [Date])
    ON t.ProjectId = s.ProjectId
WHEN MATCHED THEN UPDATE SET
    t.ProjectName = s.ProjectName, t.[Date] = s.[Date]
WHEN NOT MATCHED THEN INSERT (ProjectId, ProjectName, [Date])
    VALUES (s.ProjectId, s.ProjectName, s.[Date]);

/*------------------------------------------------------------------- DrillHole */
MERGE dbo.HG_DrillHole AS t
USING (VALUES
    (N'IZO_459_065_49_001', N'IZO_459_065_49_001', N'IZO_459_065_49', N'EPSG:4326', N'TypeA'),
    (N'IZO_459_065_49_002', N'IZO_459_065_49_002', N'IZO_459_065_49', N'EPSG:4326', N'TypeB')
) AS s (HoleId, HoleName, ProjectId, CoordinateSystemId, HoleTypeId)
    ON t.HoleId = s.HoleId
WHEN MATCHED THEN UPDATE SET
    t.HoleName = s.HoleName, t.ProjectId = s.ProjectId,
    t.CoordinateSystemId = s.CoordinateSystemId, t.HoleTypeId = s.HoleTypeId
WHEN NOT MATCHED THEN INSERT (HoleId, HoleName, ProjectId, CoordinateSystemId, HoleTypeId)
    VALUES (s.HoleId, s.HoleName, s.ProjectId, s.CoordinateSystemId, s.HoleTypeId);

/*----------------------------------------------------------------- GeneralInfo */
MERGE dbo.HG_GeneralInfo AS t
USING (VALUES (
    N'1',
    N'IZO_459_065_49',          -- ProjectId (mock data wrongly used the hole id)
    N'IZO_459_065_49_001',
    N'1', N'1', N'1', N'2',     -- Client, SubContractor, Hydrogeologist, Supervisor
    N'1', 139.5, N'1', 0, 123.0, 133.25,
    169.0, N'1',
    100.0, 0, 100.0, 2, N'trapezoidal flush', N'1', 0.75,
    N'Dantonit', N'1',
    N'1', N'2', N'1', N'2', N'2', N'1', N'2', N'2', N'2'
)) AS s (
    Id, ProjectId, DrillHoleId,
    ClientId, SubContractorId, HydrogeologistId, SupervisorId,
    RigId, FinalDepthInstruction, DiameterId, IsCoring, TopCoringDepth, BottomCoringDepth,
    ReamingDepthInstruction, ReamingDiameterId,
    NominalDiameterUpperCasing, IsCrossoverReducer, NominalDiameterLowerCasing,
    NumberOfCentraliser, ThreadType, ScreenMaterialId, ScreenSlot,
    ClayPlugType, GravelSizeId,
    UpperCasingSupplierId, CrossoverSupplierId, LowerCasingSupplierId,
    CentraliserSupplierId, ScreenSupplierId, ClaySupplierId,
    GravelSupplierId, CementSupplierId, GelCementSupplierId
)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.ProjectId = s.ProjectId, t.DrillHoleId = s.DrillHoleId,
    t.ClientId = s.ClientId, t.SubContractorId = s.SubContractorId,
    t.HydrogeologistId = s.HydrogeologistId, t.SupervisorId = s.SupervisorId,
    t.RigId = s.RigId, t.FinalDepthInstruction = s.FinalDepthInstruction,
    t.DiameterId = s.DiameterId, t.IsCoring = s.IsCoring,
    t.TopCoringDepth = s.TopCoringDepth, t.BottomCoringDepth = s.BottomCoringDepth,
    t.ReamingDepthInstruction = s.ReamingDepthInstruction,
    t.ReamingDiameterId = s.ReamingDiameterId,
    t.NominalDiameterUpperCasing = s.NominalDiameterUpperCasing,
    t.IsCrossoverReducer = s.IsCrossoverReducer,
    t.NominalDiameterLowerCasing = s.NominalDiameterLowerCasing,
    t.NumberOfCentraliser = s.NumberOfCentraliser, t.ThreadType = s.ThreadType,
    t.ScreenMaterialId = s.ScreenMaterialId, t.ScreenSlot = s.ScreenSlot,
    t.ClayPlugType = s.ClayPlugType, t.GravelSizeId = s.GravelSizeId,
    t.UpperCasingSupplierId = s.UpperCasingSupplierId,
    t.CrossoverSupplierId = s.CrossoverSupplierId,
    t.LowerCasingSupplierId = s.LowerCasingSupplierId,
    t.CentraliserSupplierId = s.CentraliserSupplierId,
    t.ScreenSupplierId = s.ScreenSupplierId, t.ClaySupplierId = s.ClaySupplierId,
    t.GravelSupplierId = s.GravelSupplierId, t.CementSupplierId = s.CementSupplierId,
    t.GelCementSupplierId = s.GelCementSupplierId,
    t.ModifiedDate = SYSUTCDATETIME()
WHEN NOT MATCHED THEN INSERT (
    Id, ProjectId, DrillHoleId,
    ClientId, SubContractorId, HydrogeologistId, SupervisorId,
    RigId, FinalDepthInstruction, DiameterId, IsCoring, TopCoringDepth, BottomCoringDepth,
    ReamingDepthInstruction, ReamingDiameterId,
    NominalDiameterUpperCasing, IsCrossoverReducer, NominalDiameterLowerCasing,
    NumberOfCentraliser, ThreadType, ScreenMaterialId, ScreenSlot,
    ClayPlugType, GravelSizeId,
    UpperCasingSupplierId, CrossoverSupplierId, LowerCasingSupplierId,
    CentraliserSupplierId, ScreenSupplierId, ClaySupplierId,
    GravelSupplierId, CementSupplierId, GelCementSupplierId
) VALUES (
    s.Id, s.ProjectId, s.DrillHoleId,
    s.ClientId, s.SubContractorId, s.HydrogeologistId, s.SupervisorId,
    s.RigId, s.FinalDepthInstruction, s.DiameterId, s.IsCoring, s.TopCoringDepth, s.BottomCoringDepth,
    s.ReamingDepthInstruction, s.ReamingDiameterId,
    s.NominalDiameterUpperCasing, s.IsCrossoverReducer, s.NominalDiameterLowerCasing,
    s.NumberOfCentraliser, s.ThreadType, s.ScreenMaterialId, s.ScreenSlot,
    s.ClayPlugType, s.GravelSizeId,
    s.UpperCasingSupplierId, s.CrossoverSupplierId, s.LowerCasingSupplierId,
    s.CentraliserSupplierId, s.ScreenSupplierId, s.ClaySupplierId,
    s.GravelSupplierId, s.CementSupplierId, s.GelCementSupplierId
);

/*-------------------------------------------------------------- LithologyLayer */
MERGE dbo.HG_LithologyLayer AS t
USING (VALUES
    (N'1', N'IZO_459_065_49_001', 1.0,  10.0, N'Sandstone', N'A layer of sandstone with varying grain sizes.'),
    (N'2', N'IZO_459_065_49_001', 10.0, 24.5, N'Siltstone', N'Interbedded siltstone.')
) AS s (Id, DrillHoleId, FromDepth, ToDepth, LithologyType, [Description])
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.DrillHoleId = s.DrillHoleId, t.FromDepth = s.FromDepth, t.ToDepth = s.ToDepth,
    t.LithologyType = s.LithologyType, t.[Description] = s.[Description]
WHEN NOT MATCHED THEN INSERT (Id, DrillHoleId, FromDepth, ToDepth, LithologyType, [Description])
    VALUES (s.Id, s.DrillHoleId, s.FromDepth, s.ToDepth, s.LithologyType, s.[Description]);

/*----------------------------------------------------------- TubingInstruction */
MERGE dbo.HG_TubingInstruction AS t
USING (VALUES
    (N'TI-001', N'IZO_459_065_49_001', N'Хамгаалалтын яндан суулгах захиалга',
     100.0, 113.0, 2.0, N'SS',  4,
     169.5, 0.0, 168.9, 5.13, 57.3, 0.0, 57.3, 169.5, 40.0,
     CAST(N'2026-08-17T00:00:00' AS DATETIME2(3))),
    (N'TI-002', N'IZO_459_065_49_002', N'Хамгаалалтын яндан суулгах захиалга',
     125.0, 140.0, 2.0, N'PVC', 6,
     180.0, 0.0, 179.5, 80.0, 150.0, 75.0, 155.0, 180.0, 42.5,
     CAST(N'2026-08-18T00:00:00' AS DATETIME2(3)))
) AS s (
    Id, DrillHoleId, [Description], DiameterDn, DiameterOd, TemperatureControl,
    MaximumMaterial, CentralizerCount, GroundLevelDepth, TubingTopDepth,
    TubingBottomDepth, ScreenTopDepth, ScreenBottomDepth, GravelTopDepth,
    GravelBottomDepth, TotalDepth, WaterLevelDepth, CreatedDate
)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.DrillHoleId = s.DrillHoleId, t.[Description] = s.[Description],
    t.DiameterDn = s.DiameterDn, t.DiameterOd = s.DiameterOd,
    t.TemperatureControl = s.TemperatureControl, t.MaximumMaterial = s.MaximumMaterial,
    t.CentralizerCount = s.CentralizerCount, t.GroundLevelDepth = s.GroundLevelDepth,
    t.TubingTopDepth = s.TubingTopDepth, t.TubingBottomDepth = s.TubingBottomDepth,
    t.ScreenTopDepth = s.ScreenTopDepth, t.ScreenBottomDepth = s.ScreenBottomDepth,
    t.GravelTopDepth = s.GravelTopDepth, t.GravelBottomDepth = s.GravelBottomDepth,
    t.TotalDepth = s.TotalDepth, t.WaterLevelDepth = s.WaterLevelDepth
WHEN NOT MATCHED THEN INSERT (
    Id, DrillHoleId, [Description], DiameterDn, DiameterOd, TemperatureControl,
    MaximumMaterial, CentralizerCount, GroundLevelDepth, TubingTopDepth,
    TubingBottomDepth, ScreenTopDepth, ScreenBottomDepth, GravelTopDepth,
    GravelBottomDepth, TotalDepth, WaterLevelDepth, CreatedDate
) VALUES (
    s.Id, s.DrillHoleId, s.[Description], s.DiameterDn, s.DiameterOd, s.TemperatureControl,
    s.MaximumMaterial, s.CentralizerCount, s.GroundLevelDepth, s.TubingTopDepth,
    s.TubingBottomDepth, s.ScreenTopDepth, s.ScreenBottomDepth, s.GravelTopDepth,
    s.GravelBottomDepth, s.TotalDepth, s.WaterLevelDepth, s.CreatedDate
);

/*-------------------------------------------------------------- TubingInterval */
MERGE dbo.HG_TubingInterval AS t
USING (VALUES
    (N'TIV-001', N'IZO_459_065_49_001', 6.0, 113.0, 6.0,   N'casing', 0, 1),
    (N'TIV-002', N'IZO_459_065_49_001', 6.0, 113.0, 12.0,  N'screen', 1, 2),
    (N'TIV-003', N'IZO_459_065_49_001', 6.0, 113.0, 18.0,  N'casing', 0, 3)
) AS s (Id, DrillHoleId, Length, Diameter, TotalLength, TubeType, HasCentralizer, Sequence)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.DrillHoleId = s.DrillHoleId, t.Length = s.Length, t.Diameter = s.Diameter,
    t.TotalLength = s.TotalLength, t.TubeType = s.TubeType,
    t.HasCentralizer = s.HasCentralizer, t.Sequence = s.Sequence
WHEN NOT MATCHED THEN INSERT (Id, DrillHoleId, Length, Diameter, TotalLength, TubeType, HasCentralizer, Sequence)
    VALUES (s.Id, s.DrillHoleId, s.Length, s.Diameter, s.TotalLength, s.TubeType, s.HasCentralizer, s.Sequence);

/*------------------------------------------------------- CompletionInstruction */
MERGE dbo.HG_CompletionInstruction AS t
USING (VALUES
    (N'CI-001', N'IZO_459_065_49_001', 100.0, 90.0)
) AS s (Id, DrillHoleId, GroundLevelDepth, TubingBottomDepth)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.DrillHoleId = s.DrillHoleId, t.GroundLevelDepth = s.GroundLevelDepth,
    t.TubingBottomDepth = s.TubingBottomDepth
WHEN NOT MATCHED THEN INSERT (Id, DrillHoleId, GroundLevelDepth, TubingBottomDepth)
    VALUES (s.Id, s.DrillHoleId, s.GroundLevelDepth, s.TubingBottomDepth);

/*------------------------------------------------------------- FillingMaterial */
MERGE dbo.HG_FillingMaterial AS t
USING (VALUES
    (N'FM-001', N'CI-001', N'gravel', 20.0, 60.0, N'Хайрга', N'Gravel'),
    (N'FM-002', N'CI-001', N'clay',   10.0, 20.0, N'Шавар',  N'Clay')
) AS s (Id, CompletionInstructionId, MaterialType, FromDepth, ToDepth, NameMn, NameEn)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.CompletionInstructionId = s.CompletionInstructionId,
    t.MaterialType = s.MaterialType, t.FromDepth = s.FromDepth,
    t.ToDepth = s.ToDepth, t.NameMn = s.NameMn, t.NameEn = s.NameEn
WHEN NOT MATCHED THEN INSERT (Id, CompletionInstructionId, MaterialType, FromDepth, ToDepth, NameMn, NameEn)
    VALUES (s.Id, s.CompletionInstructionId, s.MaterialType, s.FromDepth, s.ToDepth, s.NameMn, s.NameEn);

COMMIT TRANSACTION;
GO

PRINT N'Sample data seeded.';
GO
