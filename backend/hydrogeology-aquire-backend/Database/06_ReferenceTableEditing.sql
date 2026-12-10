/*==============================================================================
  Hydrogeology Acquire - reference data the app could not edit
  Target   : Microsoft SQL Server 2016+
  Run after: 01-05

  The Reference Tables page shows everything the sheets look up. Roughly
  half of it came from HG_REF_ tables; the rest was compiled into the
  frontend because it had nowhere to live. This adds that half, so all
  of it can be edited.

  Everything here is additive: new tables, and new nullable columns on
  HG_DrillingDiameter. Nothing existing is dropped or retyped.

  WHY THESE AND NOT THE REST
  --------------------------
  The numbers below are read by calculations, not just shown in
  dropdowns. Litres per metre decides every volume on the Caliper and
  Completion sheets; kg/m3 and kg per bag decide every weight and bag
  count. A hydrogeologist correcting one of those should not have to
  wait for a deployment.
==============================================================================*/

SET NOCOUNT ON;
GO

--------------------------------------------------------------------------------
-- HG_DrillingDiameter: the two numbers behind the label
--------------------------------------------------------------------------------
/*
  The table held only Id and Diameter ("8 1/2"), so the millimetres and
  litres per metre behind that label lived as constants in the frontend.
  They are what the volumes are actually computed from.
*/
IF COL_LENGTH(N'dbo.HG_DrillingDiameter', N'DiameterMm') IS NULL
    ALTER TABLE dbo.HG_DrillingDiameter ADD DiameterMm DECIMAL(9,3) NULL;
GO

IF COL_LENGTH(N'dbo.HG_DrillingDiameter', N'LitresPerMetre') IS NULL
    ALTER TABLE dbo.HG_DrillingDiameter ADD LitresPerMetre DECIMAL(12,6) NULL;
GO

/* Which list a size belongs to. "No Reaming" is a reaming-only option. */
IF COL_LENGTH(N'dbo.HG_DrillingDiameter', N'Usage') IS NULL
    ALTER TABLE dbo.HG_DrillingDiameter ADD Usage NVARCHAR(20) NULL;
GO

IF COL_LENGTH(N'dbo.HG_DrillingDiameter', N'SortOrder') IS NULL
    ALTER TABLE dbo.HG_DrillingDiameter ADD SortOrder INT NOT NULL
        CONSTRAINT DF_HG_DrillingDiameter_SortOrder DEFAULT (0);
GO

-- 99_Reference_Tables B4:D8 and B13:D17.
MERGE dbo.HG_DrillingDiameter AS t
USING (VALUES
    (N'1', N'4 3/4',      120.650, 11.432587, N'drilling', 10),
    (N'2', N'6 3/4',      171.450, 23.086860, N'both',     20),
    (N'3', N'8 1/2',      215.900, 36.609615, N'both',     30),
    (N'4', N'12 1/4',     311.150, 76.037791, N'both',     40),
    (N'5', N'4 1/2',      114.300, 10.260826, N'reaming',  50),
    (N'6', N'No Reaming', NULL,    NULL,      N'reaming',  60)
) AS s (Id, Diameter, DiameterMm, LitresPerMetre, Usage, SortOrder)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.Diameter = s.Diameter, t.DiameterMm = s.DiameterMm,
    t.LitresPerMetre = s.LitresPerMetre, t.Usage = s.Usage,
    t.SortOrder = s.SortOrder
WHEN NOT MATCHED THEN INSERT (Id, Diameter, DiameterMm, LitresPerMetre, Usage, SortOrder)
    VALUES (s.Id, s.Diameter, s.DiameterMm, s.LitresPerMetre, s.Usage, s.SortOrder);
GO

--------------------------------------------------------------------------------
-- HG_REF_FillingMaterialSpec  (99_Reference_Tables B20:G23)
--------------------------------------------------------------------------------
/*
  The densities and bag weights the completion volumes are converted by.
  Named ...Spec so it is not confused with HG_FillingMaterial, which is
  the per-hole record of what actually went in.
*/
IF OBJECT_ID(N'dbo.HG_REF_FillingMaterialSpec', N'U') IS NULL
CREATE TABLE dbo.HG_REF_FillingMaterialSpec
(
    Id                  NVARCHAR(64)    NOT NULL,
    NameEn              NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_FillingMaterialSpec_NameEn DEFAULT (N''),
    NameMn              NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_FillingMaterialSpec_NameMn DEFAULT (N''),

    LitresPerBag        DECIMAL(9,3)    NULL,
    KgPerBag            DECIMAL(9,3)    NULL,
    LitresPerBucket     DECIMAL(9,3)    NULL,

    /* The figure the weight formulas divide by: P16 = P15 * F21 / 1000. */
    KgPerCubicMetre     DECIMAL(12,4)   NULL,
    PlacementMassKgPerL DECIMAL(9,4)    NULL,

    SortOrder           INT             NOT NULL
        CONSTRAINT DF_HG_FillingMaterialSpec_SortOrder DEFAULT (0),

    CONSTRAINT PK_HG_REF_FillingMaterialSpec PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT CK_HG_FillingMaterialSpec_KgPerBag
        CHECK (KgPerBag IS NULL OR KgPerBag > 0),
    CONSTRAINT CK_HG_FillingMaterialSpec_KgPerM3
        CHECK (KgPerCubicMetre IS NULL OR KgPerCubicMetre > 0)
);
GO

MERGE dbo.HG_REF_FillingMaterialSpec AS t
USING (VALUES
    (N'GEL_CEMENT', N'Gel cement',  N'Шингэн цемент', NULL, 50.0, NULL,  450.0000, NULL,   10),
    (N'CEMENT',     N'Cement',      N'Өтгөн цемент',  NULL, 50.0, NULL, 1176.0000, NULL,   20),
    (N'BENTONITE',  N'Wetronit',    N'Бентонит',      20.0, 25.0, 20.0, 1250.0000, 1.2500, 30),
    (N'GRAVEL',     N'Gravel',      N'Хайрга',        18.0, 25.0, 20.0, 1388.8889, NULL,   40)
) AS s (Id, NameEn, NameMn, LitresPerBag, KgPerBag, LitresPerBucket,
        KgPerCubicMetre, PlacementMassKgPerL, SortOrder)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.NameEn = s.NameEn, t.NameMn = s.NameMn,
    t.LitresPerBag = s.LitresPerBag, t.KgPerBag = s.KgPerBag,
    t.LitresPerBucket = s.LitresPerBucket,
    t.KgPerCubicMetre = s.KgPerCubicMetre,
    t.PlacementMassKgPerL = s.PlacementMassKgPerL, t.SortOrder = s.SortOrder
WHEN NOT MATCHED THEN INSERT (Id, NameEn, NameMn, LitresPerBag, KgPerBag,
    LitresPerBucket, KgPerCubicMetre, PlacementMassKgPerL, SortOrder)
    VALUES (s.Id, s.NameEn, s.NameMn, s.LitresPerBag, s.KgPerBag,
            s.LitresPerBucket, s.KgPerCubicMetre, s.PlacementMassKgPerL, s.SortOrder);
GO

--------------------------------------------------------------------------------
-- HG_REF_TubingSize  (99_Reference_Tables B28:D33)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_REF_TubingSize', N'U') IS NULL
CREATE TABLE dbo.HG_REF_TubingSize
(
    Id              NVARCHAR(64)    NOT NULL,
    NominalDn       DECIMAL(9,3)    NOT NULL,
    InsideMm        DECIMAL(9,3)    NULL,
    OutsideMm       DECIMAL(9,3)    NULL,
    SortOrder       INT             NOT NULL
        CONSTRAINT DF_HG_TubingSize_SortOrder DEFAULT (0),

    CONSTRAINT PK_HG_REF_TubingSize PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT CK_HG_TubingSize_Diameters
        CHECK (InsideMm IS NULL OR OutsideMm IS NULL OR InsideMm <= OutsideMm)
);
GO

MERGE dbo.HG_REF_TubingSize AS t
USING (VALUES
    (N'DN80',  80.000,  77.000,  88.000, 10),
    (N'DN100', 100.000, 97.000, 113.000, 20),
    (N'DN125', 125.000, 124.000, 140.000, 30),
    (N'DN150', 150.000, 146.000, 165.000, 40),
    (N'DN175', 175.000, 172.000, 195.000, 50)
) AS s (Id, NominalDn, InsideMm, OutsideMm, SortOrder)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.NominalDn = s.NominalDn, t.InsideMm = s.InsideMm,
    t.OutsideMm = s.OutsideMm, t.SortOrder = s.SortOrder
WHEN NOT MATCHED THEN INSERT (Id, NominalDn, InsideMm, OutsideMm, SortOrder)
    VALUES (s.Id, s.NominalDn, s.InsideMm, s.OutsideMm, s.SortOrder);
GO

--------------------------------------------------------------------------------
-- HG_REF_CoreSize  (99_Reference_Tables F2:J15)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_REF_CoreSize', N'U') IS NULL
CREATE TABLE dbo.HG_REF_CoreSize
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(50)    NOT NULL
        CONSTRAINT DF_HG_CoreSize_Name DEFAULT (N''),
    HoleMm          DECIMAL(9,3)    NULL,
    CoreMm          DECIMAL(9,3)    NULL,
    LitresPerMetre  DECIMAL(12,6)   NULL,
    SortOrder       INT             NOT NULL
        CONSTRAINT DF_HG_CoreSize_SortOrder DEFAULT (0),

    CONSTRAINT PK_HG_REF_CoreSize PRIMARY KEY CLUSTERED (Id)
);
GO

MERGE dbo.HG_REF_CoreSize AS t
USING (VALUES
    (N'AQ',     N'AQ',      48.000,  27.000,  1.809557, 10),
    (N'BQ',     N'BQ',      60.000,  36.500,  2.827433, 20),
    (N'CHD76',  N'CHD76',   75.700,  85.000,  4.500716, 30),
    (N'CHD101', N'CHD101', 101.300,  47.600,  8.059512, 40),
    (N'CHD134', N'CHD134', 134.000,  63.500, 14.102609, 50),
    (N'NQ',     N'NQ',      75.700,  63.500,  4.500716, 60),
    (N'HQ',     N'HQ',      96.000,  43.500,  7.238229, 70),
    (N'PQ',     N'PQ',     122.600,  85.000, 11.805131, 80)
) AS s (Id, Name, HoleMm, CoreMm, LitresPerMetre, SortOrder)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.Name = s.Name, t.HoleMm = s.HoleMm, t.CoreMm = s.CoreMm,
    t.LitresPerMetre = s.LitresPerMetre, t.SortOrder = s.SortOrder
WHEN NOT MATCHED THEN INSERT (Id, Name, HoleMm, CoreMm, LitresPerMetre, SortOrder)
    VALUES (s.Id, s.Name, s.HoleMm, s.CoreMm, s.LitresPerMetre, s.SortOrder);
GO

--------------------------------------------------------------------------------
-- HG_REF_CasingLength  (99_Reference_Tables O52:P58)
--------------------------------------------------------------------------------
/* One row per joint length a supplier ships, which is what the tubing
   editor's length dropdown offers. */
IF OBJECT_ID(N'dbo.HG_REF_CasingLength', N'U') IS NULL
CREATE TABLE dbo.HG_REF_CasingLength
(
    Id          NVARCHAR(64)    NOT NULL,
    Supplier    NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_CasingLength_Supplier DEFAULT (N''),
    LengthM     DECIMAL(9,3)    NOT NULL,
    /* "casing" or "screen" - the two have different long joints. */
    Kind        NVARCHAR(20)    NOT NULL
        CONSTRAINT DF_HG_CasingLength_Kind DEFAULT (N'casing'),
    SortOrder   INT             NOT NULL
        CONSTRAINT DF_HG_CasingLength_SortOrder DEFAULT (0),

    CONSTRAINT PK_HG_REF_CasingLength PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT CK_HG_CasingLength_LengthM CHECK (LengthM > 0)
);
GO

MERGE dbo.HG_REF_CasingLength AS t
USING (VALUES
    (N'STUWA_1_0',  N'Stüwa', 1.000, N'casing', 10),
    (N'STUWA_1_4',  N'Stüwa', 1.400, N'casing', 20),
    (N'STUWA_2_0',  N'Stüwa', 2.000, N'casing', 30),
    (N'STUWA_2_8',  N'Stüwa', 2.800, N'casing', 40),
    (N'STUWA_5_7',  N'Stüwa', 5.700, N'casing', 50),
    (N'KNK_1_0',    N'KNK',   1.000, N'casing', 60),
    (N'KNK_1_4',    N'KNK',   1.400, N'casing', 70),
    (N'KNK_2_0',    N'KNK',   2.000, N'casing', 80),
    (N'KNK_2_8',    N'KNK',   2.800, N'casing', 90),
    (N'KNK_5_73',   N'KNK',   5.730, N'casing', 100),
    (N'SCREEN_5_66',N'Stüwa', 5.660, N'screen', 110)
) AS s (Id, Supplier, LengthM, Kind, SortOrder)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.Supplier = s.Supplier, t.LengthM = s.LengthM,
    t.Kind = s.Kind, t.SortOrder = s.SortOrder
WHEN NOT MATCHED THEN INSERT (Id, Supplier, LengthM, Kind, SortOrder)
    VALUES (s.Id, s.Supplier, s.LengthM, s.Kind, s.SortOrder);
GO

--------------------------------------------------------------------------------
-- HG_REF_DrillingPhase  (99_Reference_Tables B43:C55)
--------------------------------------------------------------------------------
/* The productivity class is what the invoice groups drilling hours by. */
IF OBJECT_ID(N'dbo.HG_REF_DrillingPhase', N'U') IS NULL
CREATE TABLE dbo.HG_REF_DrillingPhase
(
    Id          NVARCHAR(64)    NOT NULL,
    Name        NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_DrillingPhase_Name DEFAULT (N''),
    Category    NVARCHAR(20)    NOT NULL
        CONSTRAINT DF_HG_DrillingPhase_Category DEFAULT (N'Support'),
    SortOrder   INT             NOT NULL
        CONSTRAINT DF_HG_DrillingPhase_SortOrder DEFAULT (0),

    CONSTRAINT PK_HG_REF_DrillingPhase PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT CK_HG_DrillingPhase_Category
        CHECK (Category IN (N'Productive', N'Support', N'Non-Productive'))
);
GO

MERGE dbo.HG_REF_DrillingPhase AS t
USING (VALUES
    (N'DP_DRILLING', N'Drilling',        N'Productive',     10),
    (N'DP_MUD',      N'Mud preparation', N'Support',        20),
    (N'DP_SBDRILL',  N'Standby driller', N'Non-Productive', 30),
    (N'DP_SBORANO',  N'Standby Orano',   N'Non-Productive', 40),
    (N'DP_SBWEATH',  N'Standby Weather', N'Non-Productive', 50),
    (N'DP_REAMING',  N'Reaming',         N'Productive',     60),
    (N'DP_CIRC',     N'Circulation',     N'Support',        70),
    (N'DP_POOH',     N'POOH',            N'Support',        80),
    (N'DP_BREAKDN',  N'Breakdown',       N'Non-Productive', 90),
    (N'DP_MAINT',    N'Maintenance',     N'Non-Productive', 100),
    (N'DP_RIH',      N'RIH',             N'Support',        110),
    (N'DP_RODS',     N'Adding rods',     N'Support',        120),
    (N'DP_BIT',      N'Bit change',      N'Support',        130)
) AS s (Id, Name, Category, SortOrder)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.Name = s.Name, t.Category = s.Category, t.SortOrder = s.SortOrder
WHEN NOT MATCHED THEN INSERT (Id, Name, Category, SortOrder)
    VALUES (s.Id, s.Name, s.Category, s.SortOrder);
GO

--------------------------------------------------------------------------------
-- HG_REF_AirliftType  (99_Reference_Tables R53:R54)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_REF_AirliftType', N'U') IS NULL
CREATE TABLE dbo.HG_REF_AirliftType
(
    Id          NVARCHAR(64)    NOT NULL,
    Name        NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_AirliftType_Name DEFAULT (N''),
    SortOrder   INT             NOT NULL
        CONSTRAINT DF_HG_AirliftType_SortOrder DEFAULT (0),

    CONSTRAINT PK_HG_REF_AirliftType PRIMARY KEY CLUSTERED (Id)
);
GO

MERGE dbo.HG_REF_AirliftType AS t
USING (VALUES (N'SINGLE', N'Single column', 10), (N'DOUBLE', N'Double column', 20))
    AS s (Id, Name, SortOrder) ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET t.Name = s.Name, t.SortOrder = s.SortOrder
WHEN NOT MATCHED THEN INSERT (Id, Name, SortOrder)
    VALUES (s.Id, s.Name, s.SortOrder);
GO

--------------------------------------------------------------------------------
-- HG_REF_Setting  (the loose constants)
--------------------------------------------------------------------------------
/*
  One row per standalone number that has no table of its own. The
  water/cement ratio is the only one today, but keeping it typed and
  described beats another hard-coded 2.0985.
*/
IF OBJECT_ID(N'dbo.HG_REF_Setting', N'U') IS NULL
CREATE TABLE dbo.HG_REF_Setting
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(200)   NOT NULL
        CONSTRAINT DF_HG_Setting_Name DEFAULT (N''),
    NumericValue    DECIMAL(18,6)   NULL,
    TextValue       NVARCHAR(400)   NULL,
    Description     NVARCHAR(500)   NULL,

    CONSTRAINT PK_HG_REF_Setting PRIMARY KEY CLUSTERED (Id)
);
GO

MERGE dbo.HG_REF_Setting AS t
USING (VALUES
    (N'WATER_CEMENT_RATIO', N'Water to cement ratio', 2.098500, NULL,
     N'Completion_Instru!P31 divides the cement weight by this to get the mixing water. 99_Reference_Tables!J23.'),
    (N'INVENTORY_FILE', N'Inventory workbook', NULL,
     N'\\bmndulafp01\CG_HYDROGEOLOGY\1. Well_data\0. Campagne\0. Hydro Campaign 2026\4 temporary tracking files\Suivi_stock_PVC_2026.xlsx',
     N'99_Reference_Tables!K42. Where the PVC stock is tracked.')
) AS s (Id, Name, NumericValue, TextValue, Description)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.Name = s.Name, t.NumericValue = s.NumericValue,
    t.TextValue = s.TextValue, t.Description = s.Description
WHEN NOT MATCHED THEN INSERT (Id, Name, NumericValue, TextValue, Description)
    VALUES (s.Id, s.Name, s.NumericValue, s.TextValue, s.Description);
GO

SELECT 'HG_DrillingDiameter' AS [Table], COUNT(*) AS Rows FROM dbo.HG_DrillingDiameter
UNION ALL SELECT 'HG_REF_FillingMaterialSpec', COUNT(*) FROM dbo.HG_REF_FillingMaterialSpec
UNION ALL SELECT 'HG_REF_TubingSize',          COUNT(*) FROM dbo.HG_REF_TubingSize
UNION ALL SELECT 'HG_REF_CoreSize',            COUNT(*) FROM dbo.HG_REF_CoreSize
UNION ALL SELECT 'HG_REF_CasingLength',        COUNT(*) FROM dbo.HG_REF_CasingLength
UNION ALL SELECT 'HG_REF_DrillingPhase',       COUNT(*) FROM dbo.HG_REF_DrillingPhase
UNION ALL SELECT 'HG_REF_AirliftType',         COUNT(*) FROM dbo.HG_REF_AirliftType
UNION ALL SELECT 'HG_REF_Setting',             COUNT(*) FROM dbo.HG_REF_Setting;
GO

PRINT N'Reference tables for editing created and seeded.';
GO
