/*==============================================================================
  Hydrogeology Acquire - Table creation script
  Target   : Microsoft SQL Server 2016+ (uses DROP ... IF EXISTS)
  Database : ACQMN01
  Schema   : dbo (no schema is created - CREATE SCHEMA permission not required)

  NOTES
  -----
  * All tables live in [dbo] and are prefixed HG_ to keep them distinct from
    the existing Datamine Acquire tables, which would otherwise collide on
    names like Project / Client / Employee / Material.

  * Constraint and index names carry the same HG_ prefix. Constraint names must
    be unique across the whole schema in SQL Server, so an unprefixed
    PK_Project would clash with an existing Acquire constraint.

  * Required permissions: CREATE TABLE on the database plus ALTER on the dbo
    schema. No CREATE SCHEMA or CREATE DATABASE rights are needed.

  * All primary keys are NVARCHAR because every Id in the C# models is a
    string (values look like "IZO_459_065_49_001", "TI-001", "1", or a GUID
    string). NVARCHAR(64) covers a 36-char GUID with room to spare.

  * Column names match the C# property names exactly so Dapper maps without
    configuration. The one exception is GeneralInfo.CementSupplierId, which is
    spelled "CemenetSupplierId" in the C# model; the repository aliases it.

  * Run 02_SeedReferenceData.sql afterwards to load lookup values.
==============================================================================*/

SET NOCOUNT ON;
GO

/*------------------------------------------------------------------------------
  Drop in reverse dependency order. Commented out by default - uncomment only
  when you intend to rebuild from scratch. THIS DESTROYS DATA.
------------------------------------------------------------------------------*/
/*
DROP TABLE IF EXISTS dbo.HG_FillingMaterial;
DROP TABLE IF EXISTS dbo.HG_CompletionInstruction;
DROP TABLE IF EXISTS dbo.HG_TubingInterval;
DROP TABLE IF EXISTS dbo.HG_TubingInstruction;
DROP TABLE IF EXISTS dbo.HG_LithologyLayer;
DROP TABLE IF EXISTS dbo.HG_GeneralInfo;
DROP TABLE IF EXISTS dbo.HG_DrillHole;
DROP TABLE IF EXISTS dbo.HG_Project;
DROP TABLE IF EXISTS dbo.HG_Employee;
DROP TABLE IF EXISTS dbo.HG_Department;
DROP TABLE IF EXISTS dbo.HG_CasingEquipment;
DROP TABLE IF EXISTS dbo.HG_Diameter;
DROP TABLE IF EXISTS dbo.HG_DrillingDiameter;
DROP TABLE IF EXISTS dbo.HG_ThreadType;
DROP TABLE IF EXISTS dbo.HG_ClayPlugType;
DROP TABLE IF EXISTS dbo.HG_GravelSize;
DROP TABLE IF EXISTS dbo.HG_ScreenSlot;
DROP TABLE IF EXISTS dbo.HG_ScreenMaterial;
DROP TABLE IF EXISTS dbo.HG_Material;
DROP TABLE IF EXISTS dbo.HG_Rig;
DROP TABLE IF EXISTS dbo.HG_Supplier;
DROP TABLE IF EXISTS dbo.HG_SubContractor;
DROP TABLE IF EXISTS dbo.HG_Client;
DROP TABLE IF EXISTS dbo.HG_HoleType;
DROP TABLE IF EXISTS dbo.HG_CoordinateSystem;
GO
*/

/*==============================================================================
  SECTION 1 - REFERENCE / LOOKUP TABLES
==============================================================================*/

--------------------------------------------------------------------------------
-- CoordinateSystem
-- NOTE: CoordinateX/Y/Z are modelled here because the C# CoordinateSystem class
-- carries them, but conceptually a coordinate belongs to a DrillHole, not to the
-- coordinate system definition. See "Known modelling issues" in the README.
-- They are NVARCHAR because the model types them as string (values arrive
-- pre-formatted, e.g. "421,171.50").
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_CoordinateSystem', N'U') IS NULL
CREATE TABLE dbo.HG_CoordinateSystem
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(200)   NULL,
    CoordinateX     NVARCHAR(50)    NULL,
    CoordinateY     NVARCHAR(50)    NULL,
    CoordinateZ     NVARCHAR(50)    NULL,
    CONSTRAINT PK_HG_CoordinateSystem PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- HoleType
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_HoleType', N'U') IS NULL
CREATE TABLE dbo.HG_HoleType
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(200)   NULL,
    Purpose         NVARCHAR(200)   NULL,
    CONSTRAINT PK_HG_HoleType PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- Client
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_Client', N'U') IS NULL
CREATE TABLE dbo.HG_Client
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(200)   NOT NULL,
    CONSTRAINT PK_HG_Client PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- SubContractor
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_SubContractor', N'U') IS NULL
CREATE TABLE dbo.HG_SubContractor
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(200)   NOT NULL,
    CONSTRAINT PK_HG_SubContractor PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- Supplier  (casing, screen, clay, gravel, cement suppliers all come from here)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_Supplier', N'U') IS NULL
CREATE TABLE dbo.HG_Supplier
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(200)   NOT NULL,
    CONSTRAINT PK_HG_Supplier PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- Rig
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_Rig', N'U') IS NULL
CREATE TABLE dbo.HG_Rig
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(100)   NOT NULL,
    CONSTRAINT PK_HG_Rig PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- Material  (generic material list: SS, PVC, ...)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_Material', N'U') IS NULL
CREATE TABLE dbo.HG_Material
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(100)   NOT NULL,
    CONSTRAINT PK_HG_Material PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- ScreenMaterial
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_ScreenMaterial', N'U') IS NULL
CREATE TABLE dbo.HG_ScreenMaterial
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(100)   NOT NULL,
    CONSTRAINT PK_HG_ScreenMaterial PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- ScreenSlot
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_ScreenSlot', N'U') IS NULL
CREATE TABLE dbo.HG_ScreenSlot
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(100)   NOT NULL,
    CONSTRAINT PK_HG_ScreenSlot PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- GravelSize
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_GravelSize', N'U') IS NULL
CREATE TABLE dbo.HG_GravelSize
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(100)   NOT NULL,
    CONSTRAINT PK_HG_GravelSize PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- ClayPlugType
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_ClayPlugType', N'U') IS NULL
CREATE TABLE dbo.HG_ClayPlugType
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(100)   NOT NULL,
    CONSTRAINT PK_HG_ClayPlugType PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- ThreadType
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_ThreadType', N'U') IS NULL
CREATE TABLE dbo.HG_ThreadType
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(100)   NOT NULL,
    CONSTRAINT PK_HG_ThreadType PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- DrillingDiameter  (bit sizes in imperial fractions, e.g. "12 1/4")
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_DrillingDiameter', N'U') IS NULL
CREATE TABLE dbo.HG_DrillingDiameter
(
    Id              NVARCHAR(64)    NOT NULL,
    Diameter        NVARCHAR(50)    NOT NULL,
    CONSTRAINT PK_HG_DrillingDiameter PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- Diameter  (richer diameter list with unit + type discriminator)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_Diameter', N'U') IS NULL
CREATE TABLE dbo.HG_Diameter
(
    Id              NVARCHAR(64)    NOT NULL,
    Label           NVARCHAR(100)   NOT NULL,
    Value           NVARCHAR(50)    NOT NULL,
    Unit            NVARCHAR(20)    NOT NULL,
    Type            NVARCHAR(50)    NOT NULL,
    CONSTRAINT PK_HG_Diameter PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- CasingEquipment
-- CaseType / Category are the Enums.CasingCaseType and Enums.CasingCategory
-- enums, persisted as their underlying int values.
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_CasingEquipment', N'U') IS NULL
CREATE TABLE dbo.HG_CasingEquipment
(
    Id              NVARCHAR(64)    NOT NULL,
    NameEn          NVARCHAR(200)   NOT NULL CONSTRAINT DF_HG_CasingEquipment_NameEn DEFAULT (N''),
    NameMn          NVARCHAR(200)   NOT NULL CONSTRAINT DF_HG_CasingEquipment_NameMn DEFAULT (N''),
    CaseType        INT             NOT NULL CONSTRAINT DF_HG_CasingEquipment_CaseType DEFAULT (0),
    Category        INT             NOT NULL CONSTRAINT DF_HG_CasingEquipment_Category DEFAULT (0),
    CONSTRAINT PK_HG_CasingEquipment PRIMARY KEY CLUSTERED (Id),
    -- 0=None 1=UpperCasing 2=Crossover 3=LowerCasing 4=Centraliser 5=Screen
    CONSTRAINT CK_HG_CasingEquipment_CaseType CHECK (CaseType BETWEEN 0 AND 5),
    -- 0=None 1=Casing 2=Screen 3=Centraliser 4=Crossover
    CONSTRAINT CK_HG_CasingEquipment_Category CHECK (Category BETWEEN 0 AND 4)
);
GO

--------------------------------------------------------------------------------
-- Department
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_Department', N'U') IS NULL
CREATE TABLE dbo.HG_Department
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(200)   NOT NULL,
    CONSTRAINT PK_HG_Department PRIMARY KEY CLUSTERED (Id)
);
GO

--------------------------------------------------------------------------------
-- Employee  (source of Hydrogeologist / Supervisor pickers)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_Employee', N'U') IS NULL
CREATE TABLE dbo.HG_Employee
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(200)   NOT NULL,
    DepartmentId    NVARCHAR(64)    NULL,
    Position        NVARCHAR(100)   NULL,
    CONSTRAINT PK_HG_Employee PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_HG_Employee_Department FOREIGN KEY (DepartmentId)
        REFERENCES dbo.HG_Department (Id)
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_Employee_DepartmentId'
                 AND object_id = OBJECT_ID(N'dbo.HG_Employee'))
CREATE NONCLUSTERED INDEX IX_HG_Employee_DepartmentId
    ON dbo.HG_Employee (DepartmentId);
GO


/*==============================================================================
  SECTION 2 - CORE ENTITIES
==============================================================================*/

--------------------------------------------------------------------------------
-- Project
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_Project', N'U') IS NULL
CREATE TABLE dbo.HG_Project
(
    ProjectId       NVARCHAR(64)    NOT NULL,
    ProjectName     NVARCHAR(200)   NOT NULL,
    [Date]          DATE            NULL,
    CONSTRAINT PK_HG_Project PRIMARY KEY CLUSTERED (ProjectId)
);
GO

--------------------------------------------------------------------------------
-- DrillHole
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_DrillHole', N'U') IS NULL
CREATE TABLE dbo.HG_DrillHole
(
    HoleId              NVARCHAR(64)    NOT NULL,
    HoleName            NVARCHAR(200)   NOT NULL,
    ProjectId           NVARCHAR(64)    NOT NULL,
    CoordinateSystemId  NVARCHAR(64)    NULL,
    HoleTypeId          NVARCHAR(64)    NULL,
    CONSTRAINT PK_HG_DrillHole PRIMARY KEY CLUSTERED (HoleId),
    CONSTRAINT FK_HG_DrillHole_Project FOREIGN KEY (ProjectId)
        REFERENCES dbo.HG_Project (ProjectId) ON DELETE CASCADE,
    CONSTRAINT FK_HG_DrillHole_CoordinateSystem FOREIGN KEY (CoordinateSystemId)
        REFERENCES dbo.HG_CoordinateSystem (Id),
    CONSTRAINT FK_HG_DrillHole_HoleType FOREIGN KEY (HoleTypeId)
        REFERENCES dbo.HG_HoleType (Id)
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_DrillHole_ProjectId'
                 AND object_id = OBJECT_ID(N'dbo.HG_DrillHole'))
CREATE NONCLUSTERED INDEX IX_HG_DrillHole_ProjectId
    ON dbo.HG_DrillHole (ProjectId) INCLUDE (HoleName);
GO

--------------------------------------------------------------------------------
-- GeneralInfo
-- One row per drill hole. This table intentionally flattens what the unused
-- DrillingInstruction / ReamingInstruction / CasingInformation / CasingMaterial
-- / CasingSupplier models describe - see README before adding those tables.
--
-- ClayPlugType and ThreadType are stored as free text (NVARCHAR) because the
-- C# model types them as string names rather than lookup ids, unlike
-- ScreenMaterialId / GravelSizeId. Kept as-is to avoid breaking the API shape.
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_GeneralInfo', N'U') IS NULL
CREATE TABLE dbo.HG_GeneralInfo
(
    Id                          NVARCHAR(64)    NOT NULL,
    ProjectId                   NVARCHAR(64)    NOT NULL,
    DrillHoleId                 NVARCHAR(64)    NOT NULL,

    -- Parties
    ClientId                    NVARCHAR(64)    NULL,
    SubContractorId             NVARCHAR(64)    NULL,
    HydrogeologistId            NVARCHAR(64)    NULL,
    SupervisorId                NVARCHAR(64)    NULL,

    -- Drilling instruction
    RigId                       NVARCHAR(64)    NULL,
    FinalDepthInstruction       DECIMAL(9,3)    NULL,
    DiameterId                  NVARCHAR(64)    NULL,
    IsCoring                    BIT             NULL,
    TopCoringDepth              DECIMAL(9,3)    NULL,
    BottomCoringDepth           DECIMAL(9,3)    NULL,

    -- Reaming instruction
    ReamingDepthInstruction     DECIMAL(9,3)    NULL,
    ReamingDiameterId           NVARCHAR(64)    NULL,

    -- Casing information
    NominalDiameterUpperCasing  DECIMAL(9,3)    NULL,
    IsCrossoverReducer          BIT             NULL,
    NominalDiameterLowerCasing  DECIMAL(9,3)    NULL,
    NumberOfCentraliser         SMALLINT        NULL,
    ThreadType                  NVARCHAR(100)   NULL,
    ScreenMaterialId            NVARCHAR(64)    NULL,
    ScreenSlot                  DECIMAL(9,3)    NULL,

    -- Casing material
    ClayPlugType                NVARCHAR(100)   NULL,
    GravelSizeId                NVARCHAR(64)    NULL,

    -- Casing suppliers
    UpperCasingSupplierId       NVARCHAR(64)    NULL,
    CrossoverSupplierId         NVARCHAR(64)    NULL,
    LowerCasingSupplierId       NVARCHAR(64)    NULL,
    CentraliserSupplierId       NVARCHAR(64)    NULL,
    ScreenSupplierId            NVARCHAR(64)    NULL,
    ClaySupplierId              NVARCHAR(64)    NULL,
    GravelSupplierId            NVARCHAR(64)    NULL,
    -- Spelled correctly here; aliased to the model's "CemenetSupplierId" typo
    -- inside GeneralInfoRepository.
    CementSupplierId            NVARCHAR(64)    NULL,
    GelCementSupplierId         NVARCHAR(64)    NULL,

    -- Audit
    CreatedDate                 DATETIME2(3)    NOT NULL
        CONSTRAINT DF_HG_GeneralInfo_CreatedDate DEFAULT (SYSUTCDATETIME()),
    ModifiedDate                DATETIME2(3)    NULL,

    CONSTRAINT PK_HG_GeneralInfo PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_HG_GeneralInfo_DrillHoleId UNIQUE (DrillHoleId),

    CONSTRAINT FK_HG_GeneralInfo_DrillHole FOREIGN KEY (DrillHoleId)
        REFERENCES dbo.HG_DrillHole (HoleId) ON DELETE CASCADE,
    CONSTRAINT FK_HG_GeneralInfo_Project FOREIGN KEY (ProjectId)
        REFERENCES dbo.HG_Project (ProjectId),
    CONSTRAINT FK_HG_GeneralInfo_Client FOREIGN KEY (ClientId)
        REFERENCES dbo.HG_Client (Id),
    CONSTRAINT FK_HG_GeneralInfo_SubContractor FOREIGN KEY (SubContractorId)
        REFERENCES dbo.HG_SubContractor (Id),
    CONSTRAINT FK_HG_GeneralInfo_Hydrogeologist FOREIGN KEY (HydrogeologistId)
        REFERENCES dbo.HG_Employee (Id),
    CONSTRAINT FK_HG_GeneralInfo_Supervisor FOREIGN KEY (SupervisorId)
        REFERENCES dbo.HG_Employee (Id),
    CONSTRAINT FK_HG_GeneralInfo_Rig FOREIGN KEY (RigId)
        REFERENCES dbo.HG_Rig (Id),
    CONSTRAINT FK_HG_GeneralInfo_Diameter FOREIGN KEY (DiameterId)
        REFERENCES dbo.HG_DrillingDiameter (Id),
    CONSTRAINT FK_HG_GeneralInfo_ReamingDiameter FOREIGN KEY (ReamingDiameterId)
        REFERENCES dbo.HG_DrillingDiameter (Id),
    CONSTRAINT FK_HG_GeneralInfo_ScreenMaterial FOREIGN KEY (ScreenMaterialId)
        REFERENCES dbo.HG_ScreenMaterial (Id),
    CONSTRAINT FK_HG_GeneralInfo_GravelSize FOREIGN KEY (GravelSizeId)
        REFERENCES dbo.HG_GravelSize (Id),
    CONSTRAINT FK_HG_GeneralInfo_UpperCasingSupplier FOREIGN KEY (UpperCasingSupplierId)
        REFERENCES dbo.HG_Supplier (Id),
    CONSTRAINT FK_HG_GeneralInfo_CrossoverSupplier FOREIGN KEY (CrossoverSupplierId)
        REFERENCES dbo.HG_Supplier (Id),
    CONSTRAINT FK_HG_GeneralInfo_LowerCasingSupplier FOREIGN KEY (LowerCasingSupplierId)
        REFERENCES dbo.HG_Supplier (Id),
    CONSTRAINT FK_HG_GeneralInfo_CentraliserSupplier FOREIGN KEY (CentraliserSupplierId)
        REFERENCES dbo.HG_Supplier (Id),
    CONSTRAINT FK_HG_GeneralInfo_ScreenSupplier FOREIGN KEY (ScreenSupplierId)
        REFERENCES dbo.HG_Supplier (Id),
    CONSTRAINT FK_HG_GeneralInfo_ClaySupplier FOREIGN KEY (ClaySupplierId)
        REFERENCES dbo.HG_Supplier (Id),
    CONSTRAINT FK_HG_GeneralInfo_GravelSupplier FOREIGN KEY (GravelSupplierId)
        REFERENCES dbo.HG_Supplier (Id),
    CONSTRAINT FK_HG_GeneralInfo_CementSupplier FOREIGN KEY (CementSupplierId)
        REFERENCES dbo.HG_Supplier (Id),
    CONSTRAINT FK_HG_GeneralInfo_GelCementSupplier FOREIGN KEY (GelCementSupplierId)
        REFERENCES dbo.HG_Supplier (Id),

    CONSTRAINT CK_HG_GeneralInfo_CoringDepths
        CHECK (TopCoringDepth IS NULL OR BottomCoringDepth IS NULL
               OR TopCoringDepth <= BottomCoringDepth)
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_GeneralInfo_ProjectId'
                 AND object_id = OBJECT_ID(N'dbo.HG_GeneralInfo'))
CREATE NONCLUSTERED INDEX IX_HG_GeneralInfo_ProjectId
    ON dbo.HG_GeneralInfo (ProjectId);
GO

--------------------------------------------------------------------------------
-- LithologyLayer
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_LithologyLayer', N'U') IS NULL
CREATE TABLE dbo.HG_LithologyLayer
(
    Id              NVARCHAR(64)    NOT NULL,
    DrillHoleId     NVARCHAR(64)    NOT NULL,
    FromDepth       DECIMAL(9,3)    NULL,
    ToDepth         DECIMAL(9,3)    NULL,
    LithologyType   NVARCHAR(100)   NULL,
    [Description]   NVARCHAR(1000)  NULL,
    CONSTRAINT PK_HG_LithologyLayer PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_HG_LithologyLayer_DrillHole FOREIGN KEY (DrillHoleId)
        REFERENCES dbo.HG_DrillHole (HoleId) ON DELETE CASCADE,
    CONSTRAINT CK_HG_LithologyLayer_Depths
        CHECK (FromDepth IS NULL OR ToDepth IS NULL OR FromDepth <= ToDepth)
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_LithologyLayer_DrillHoleId'
                 AND object_id = OBJECT_ID(N'dbo.HG_LithologyLayer'))
CREATE NONCLUSTERED INDEX IX_HG_LithologyLayer_DrillHoleId
    ON dbo.HG_LithologyLayer (DrillHoleId, FromDepth);
GO

--------------------------------------------------------------------------------
-- TubingInstruction
-- One row per drill hole (the API fetches a single instruction per hole).
-- Description / MaximumMaterial hold Mongolian text - NVARCHAR is required.
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_TubingInstruction', N'U') IS NULL
CREATE TABLE dbo.HG_TubingInstruction
(
    Id                  NVARCHAR(64)    NOT NULL,
    DrillHoleId         NVARCHAR(64)    NOT NULL,
    [Description]       NVARCHAR(500)   NOT NULL
        CONSTRAINT DF_HG_TubingInstruction_Description DEFAULT (N''),

    DiameterDn          DECIMAL(9,3)    NULL,
    DiameterOd          DECIMAL(9,3)    NULL,
    TemperatureControl  DECIMAL(9,3)    NULL,
    MaximumMaterial     NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_TubingInstruction_MaximumMaterial DEFAULT (N''),
    CentralizerCount    INT             NULL,

    GroundLevelDepth    DECIMAL(9,3)    NULL,
    TubingTopDepth      DECIMAL(9,3)    NULL,
    TubingBottomDepth   DECIMAL(9,3)    NULL,
    ScreenTopDepth      DECIMAL(9,3)    NULL,
    ScreenBottomDepth   DECIMAL(9,3)    NULL,
    GravelTopDepth      DECIMAL(9,3)    NULL,
    GravelBottomDepth   DECIMAL(9,3)    NULL,
    TotalDepth          DECIMAL(9,3)    NULL,
    WaterLevelDepth     DECIMAL(9,3)    NULL,

    CreatedDate         DATETIME2(3)    NOT NULL
        CONSTRAINT DF_HG_TubingInstruction_CreatedDate DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT PK_HG_TubingInstruction PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_HG_TubingInstruction_DrillHoleId UNIQUE (DrillHoleId),
    CONSTRAINT FK_HG_TubingInstruction_DrillHole FOREIGN KEY (DrillHoleId)
        REFERENCES dbo.HG_DrillHole (HoleId) ON DELETE CASCADE,
    CONSTRAINT CK_HG_TubingInstruction_TubingDepths
        CHECK (TubingTopDepth IS NULL OR TubingBottomDepth IS NULL
               OR TubingTopDepth <= TubingBottomDepth),
    CONSTRAINT CK_HG_TubingInstruction_ScreenDepths
        CHECK (ScreenTopDepth IS NULL OR ScreenBottomDepth IS NULL
               OR ScreenTopDepth <= ScreenBottomDepth),
    CONSTRAINT CK_HG_TubingInstruction_GravelDepths
        CHECK (GravelTopDepth IS NULL OR GravelBottomDepth IS NULL
               OR GravelTopDepth <= GravelBottomDepth)
);
GO

--------------------------------------------------------------------------------
-- TubingInterval
-- Linked by DrillHoleId (not by instruction id) because the C# model exposes
-- only DrillHoleId, and the same intervals are surfaced under both
-- TubingInstruction.Intervals and CompletionInstruction.TubingIntervals.
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_TubingInterval', N'U') IS NULL
CREATE TABLE dbo.HG_TubingInterval
(
    Id              NVARCHAR(64)    NOT NULL,
    DrillHoleId     NVARCHAR(64)    NOT NULL,
    Length          DECIMAL(9,3)    NOT NULL
        CONSTRAINT DF_HG_TubingInterval_Length DEFAULT (0),
    Diameter        DECIMAL(9,3)    NULL,
    TotalLength     DECIMAL(9,3)    NULL,
    TubeType        NVARCHAR(100)   NULL,
    HasCentralizer  BIT             NULL,
    Sequence        INT             NULL,
    CONSTRAINT PK_HG_TubingInterval PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_HG_TubingInterval_DrillHole FOREIGN KEY (DrillHoleId)
        REFERENCES dbo.HG_DrillHole (HoleId) ON DELETE CASCADE
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_TubingInterval_DrillHoleId'
                 AND object_id = OBJECT_ID(N'dbo.HG_TubingInterval'))
CREATE NONCLUSTERED INDEX IX_HG_TubingInterval_DrillHoleId
    ON dbo.HG_TubingInterval (DrillHoleId, Sequence);
GO

--------------------------------------------------------------------------------
-- CompletionInstruction
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_CompletionInstruction', N'U') IS NULL
CREATE TABLE dbo.HG_CompletionInstruction
(
    Id                  NVARCHAR(64)    NOT NULL,
    DrillHoleId         NVARCHAR(64)    NOT NULL,
    GroundLevelDepth    DECIMAL(9,3)    NULL,
    TubingBottomDepth   DECIMAL(9,3)    NULL,
    CreatedDate         DATETIME2(3)    NOT NULL
        CONSTRAINT DF_HG_CompletionInstruction_CreatedDate DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_HG_CompletionInstruction PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_HG_CompletionInstruction_DrillHole FOREIGN KEY (DrillHoleId)
        REFERENCES dbo.HG_DrillHole (HoleId) ON DELETE CASCADE
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_CompletionInstruction_DrillHoleId'
                 AND object_id = OBJECT_ID(N'dbo.HG_CompletionInstruction'))
CREATE NONCLUSTERED INDEX IX_HG_CompletionInstruction_DrillHoleId
    ON dbo.HG_CompletionInstruction (DrillHoleId);
GO

--------------------------------------------------------------------------------
-- FillingMaterial
-- Child of CompletionInstruction. CompletionInstructionId does not exist on the
-- C# FillingMaterial model; it has been added there as part of this change so
-- the collection can be loaded and saved.
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_FillingMaterial', N'U') IS NULL
CREATE TABLE dbo.HG_FillingMaterial
(
    Id                          NVARCHAR(64)    NOT NULL,
    CompletionInstructionId     NVARCHAR(64)    NOT NULL,
    MaterialType                NVARCHAR(50)    NOT NULL,
    FromDepth                   DECIMAL(9,3)    NOT NULL
        CONSTRAINT DF_HG_FillingMaterial_FromDepth DEFAULT (0),
    ToDepth                     DECIMAL(9,3)    NOT NULL
        CONSTRAINT DF_HG_FillingMaterial_ToDepth DEFAULT (0),
    NameMn                      NVARCHAR(200)   NOT NULL
        CONSTRAINT DF_HG_FillingMaterial_NameMn DEFAULT (N''),
    NameEn                      NVARCHAR(200)   NOT NULL
        CONSTRAINT DF_HG_FillingMaterial_NameEn DEFAULT (N''),
    CONSTRAINT PK_HG_FillingMaterial PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_HG_FillingMaterial_CompletionInstruction
        FOREIGN KEY (CompletionInstructionId)
        REFERENCES dbo.HG_CompletionInstruction (Id) ON DELETE CASCADE,
    CONSTRAINT CK_HG_FillingMaterial_Depths CHECK (FromDepth <= ToDepth)
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_FillingMaterial_CompletionInstructionId'
                 AND object_id = OBJECT_ID(N'dbo.HG_FillingMaterial'))
CREATE NONCLUSTERED INDEX IX_HG_FillingMaterial_CompletionInstructionId
    ON dbo.HG_FillingMaterial (CompletionInstructionId, FromDepth);
GO

PRINT N'HG_ tables created successfully.';
GO
