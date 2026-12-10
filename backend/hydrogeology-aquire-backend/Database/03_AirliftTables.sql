/*==============================================================================
  Hydrogeology Acquire - Airlift development sheet tables
  Target   : Microsoft SQL Server 2016+
  Run after: 01_CreateTables.sql

  The airlift sheet was previously only implemented in the frontend, which
  called /api/Airlift/... against a controller that did not exist. These two
  tables back that feature.

  MODELLING NOTES
  ---------------
  * Header and Reception are value objects owned by the report - they have no
    identity or lifetime of their own - so they are flattened into
    HG_AirliftReport with Header/Reception column prefixes rather than split
    into satellite tables. The repository re-nests them on read.

  * The casing/screen pipes and the air/water columns are flattened the same
    way. Their Role/Kind discriminators ("casing"/"screen", "air"/"water") are
    fixed by the column they live in, so they are not stored.

  * Date and FromTime are NVARCHAR, not DATE/TIME. The sheet is transcribed
    from paper and partial entries ("08:3", "") must round-trip unchanged
    while a row is still being filled in. Validate on the way in, not here.
==============================================================================*/

SET NOCOUNT ON;
GO

--------------------------------------------------------------------------------
-- AirliftReport  (one row per drill hole)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_AirliftReport', N'U') IS NULL
CREATE TABLE dbo.HG_AirliftReport
(
    Id                              NVARCHAR(64)    NOT NULL,
    DrillHoleId                     NVARCHAR(64)    NOT NULL,

    -- Header ------------------------------------------------------------
    HeaderDate                      NVARCHAR(32)    NOT NULL
        CONSTRAINT DF_HG_AirliftReport_HeaderDate DEFAULT (N''),
    HeaderWellId                    NVARCHAR(64)    NOT NULL
        CONSTRAINT DF_HG_AirliftReport_HeaderWellId DEFAULT (N''),

    HeaderStickUpM                  DECIMAL(9,3)    NULL,
    HeaderStaticLevelBeforeM        DECIMAL(9,3)    NULL,
    HeaderStaticLevelAfterM         DECIMAL(9,3)    NULL,
    HeaderScreenTopM                DECIMAL(9,3)    NULL,
    HeaderScreenBottomM             DECIMAL(9,3)    NULL,
    HeaderTheoreticalDepthM         DECIMAL(9,3)    NULL,
    HeaderHoleDepthBeforeM          DECIMAL(9,3)    NULL,
    HeaderHoleDepthAfterM           DECIMAL(9,3)    NULL,

    HeaderCasingType                NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_AirliftReport_CasingType DEFAULT (N''),
    HeaderCasingInsideDiameterMm    DECIMAL(9,3)    NULL,
    HeaderScreenType                NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_AirliftReport_ScreenType DEFAULT (N''),
    HeaderScreenInsideDiameterMm    DECIMAL(9,3)    NULL,

    HeaderAirColumnIsUsed           BIT             NOT NULL
        CONSTRAINT DF_HG_AirliftReport_AirUsed DEFAULT (0),
    HeaderAirColumnType             NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_AirliftReport_AirType DEFAULT (N''),
    HeaderAirColumnDiameterMm       DECIMAL(9,3)    NULL,
    HeaderAirColumnDepthM           DECIMAL(9,3)    NULL,

    HeaderWaterColumnIsUsed         BIT             NOT NULL
        CONSTRAINT DF_HG_AirliftReport_WaterUsed DEFAULT (0),
    HeaderWaterColumnType           NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_AirliftReport_WaterType DEFAULT (N''),
    HeaderWaterColumnDiameterMm     DECIMAL(9,3)    NULL,
    HeaderWaterColumnDepthM         DECIMAL(9,3)    NULL,

    HeaderCompressorType            NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_AirliftReport_CompressorType DEFAULT (N''),

    -- Reception ---------------------------------------------------------
    ReceptionFinalDepthM            DECIMAL(9,3)    NULL,
    ReceptionFlowRateM3h            DECIMAL(9,3)    NULL,
    ReceptionWaterQuality           NVARCHAR(200)   NOT NULL
        CONSTRAINT DF_HG_AirliftReport_RecQuality DEFAULT (N''),
    ReceptionSprAfterDevelopment    NVARCHAR(200)   NOT NULL
        CONSTRAINT DF_HG_AirliftReport_RecSpr DEFAULT (N''),
    ReceptionSupervisor             NVARCHAR(200)   NOT NULL
        CONSTRAINT DF_HG_AirliftReport_RecSupervisor DEFAULT (N''),
    ReceptionCompressorOperator     NVARCHAR(200)   NOT NULL
        CONSTRAINT DF_HG_AirliftReport_RecOperator DEFAULT (N''),
    ReceptionHydrogeologist         NVARCHAR(200)   NOT NULL
        CONSTRAINT DF_HG_AirliftReport_RecHydro DEFAULT (N''),

    -- Audit -------------------------------------------------------------
    CreatedDate                     DATETIME2(3)    NOT NULL
        CONSTRAINT DF_HG_AirliftReport_CreatedDate DEFAULT (SYSUTCDATETIME()),
    ModifiedDate                    DATETIME2(3)    NULL,

    CONSTRAINT PK_HG_AirliftReport PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_HG_AirliftReport_DrillHoleId UNIQUE (DrillHoleId),
    CONSTRAINT FK_HG_AirliftReport_DrillHole FOREIGN KEY (DrillHoleId)
        REFERENCES dbo.HG_DrillHole (HoleId) ON DELETE CASCADE,

    CONSTRAINT CK_HG_AirliftReport_ScreenDepths
        CHECK (HeaderScreenTopM IS NULL OR HeaderScreenBottomM IS NULL
               OR HeaderScreenTopM <= HeaderScreenBottomM)
);
GO

--------------------------------------------------------------------------------
-- AirliftStep  (rows of the development table)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_AirliftStep', N'U') IS NULL
CREATE TABLE dbo.HG_AirliftStep
(
    Id                  NVARCHAR(64)    NOT NULL,
    AirliftReportId     NVARCHAR(64)    NOT NULL,

    Sequence            INT             NOT NULL
        CONSTRAINT DF_HG_AirliftStep_Sequence DEFAULT (1),

    Kind                NVARCHAR(10)    NOT NULL
        CONSTRAINT DF_HG_AirliftStep_Kind DEFAULT (N'start'),
    Label               NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_AirliftStep_Label DEFAULT (N''),

    FromTime            NVARCHAR(16)    NOT NULL
        CONSTRAINT DF_HG_AirliftStep_FromTime DEFAULT (N''),

    PressureBar         DECIMAL(9,3)    NULL,
    TimeMinutes         INT             NULL,
    FlowRateM3h         DECIMAL(9,3)    NULL,
    Ph                  DECIMAL(9,3)    NULL,
    EcMsCm              DECIMAL(12,3)   NULL,
    TemperatureC        DECIMAL(9,3)    NULL,

    WaterQuality        NVARCHAR(200)   NOT NULL
        CONSTRAINT DF_HG_AirliftStep_WaterQuality DEFAULT (N''),
    SampleNumber        NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_AirliftStep_SampleNumber DEFAULT (N''),
    Observation         NVARCHAR(1000)  NOT NULL
        CONSTRAINT DF_HG_AirliftStep_Observation DEFAULT (N''),

    CONSTRAINT PK_HG_AirliftStep PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_HG_AirliftStep_AirliftReport FOREIGN KEY (AirliftReportId)
        REFERENCES dbo.HG_AirliftReport (Id) ON DELETE CASCADE,
    CONSTRAINT CK_HG_AirliftStep_Kind CHECK (Kind IN (N'start', N'stop')),
    CONSTRAINT CK_HG_AirliftStep_TimeMinutes
        CHECK (TimeMinutes IS NULL OR TimeMinutes >= 0)
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_AirliftStep_AirliftReportId'
                 AND object_id = OBJECT_ID(N'dbo.HG_AirliftStep'))
CREATE NONCLUSTERED INDEX IX_HG_AirliftStep_AirliftReportId
    ON dbo.HG_AirliftStep (AirliftReportId, Sequence);
GO

PRINT N'HG_Airlift tables created successfully.';
GO
