/*==============================================================================
  Hydrogeology Acquire - Completion log and input report tables
  Target   : Microsoft SQL Server 2016+
  Run after: 01_CreateTables.sql (and 03_AirliftTables.sql)

  Backs the Log Completion and Input Report pages, ported from the
  Log_Completion and Input_Report sheets of the Master file.

  Completion_Report and Final_Report get no tables. Every cell on those two
  sheets is a formula over the sheets below plus Completion_Instru,
  Tubing_Instru and General_Info - they are views, not forms - so storing
  them would create a second copy of the truth that could drift.

  MODELLING NOTES
  ---------------
  * HG_CompletionPhase is a reference table, not an enum. The phase drives
    every total on the two report pages (hours by phase, bags by phase,
    weight by phase), so the vocabulary has to be data the business can
    extend without a redeploy.

  * A log entry stores only its start time. On the sheet the "To" column is
    =F(next row), so an end time is the next entry's start. Storing both
    would let them disagree. Duration is derived on read.

  * KgPerBag lives on the phase. On the sheet the multiplier is baked into
    each row's formula (=K15*25 for gravel, =K18*50 for clay), which is why
    the workbook disagreed with its own reference table. Clay is seeded at
    50 to match the formulas, which is what the reports were built on.
==============================================================================*/

SET NOCOUNT ON;
GO

--------------------------------------------------------------------------------
-- CompletionPhase  (reference data - the vocabulary the reports group by)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_CompletionPhase', N'U') IS NULL
CREATE TABLE dbo.HG_CompletionPhase
(
    Id              NVARCHAR(64)    NOT NULL,
    Name            NVARCHAR(100)   NOT NULL,

    /*
      Drives how the reports aggregate each phase:
        Filling   - consumes bags, has a top depth  (Gravel, Clay Plug, ...)
        Curing    - counted into "Total Curing"
        Standby   - counted into "Total other standby"
        Geophysic - counted into "Total Geophysic"  (Logging Phase 1-3)
        Operation - shown on its own row            (Casing Run In Hole, ...)
    */
    Category        NVARCHAR(20)    NOT NULL
        CONSTRAINT DF_HG_CompletionPhase_Category DEFAULT (N'Operation'),

    /* Only set for Filling phases. Weight (kg) = Bags * KgPerBag. */
    KgPerBag        DECIMAL(9,3)    NULL,

    /* Order the phases appear in the dropdown on the log sheet. */
    SortOrder       INT             NOT NULL
        CONSTRAINT DF_HG_CompletionPhase_SortOrder DEFAULT (0),

    CONSTRAINT PK_HG_CompletionPhase PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_HG_CompletionPhase_Name UNIQUE (Name),
    CONSTRAINT CK_HG_CompletionPhase_Category CHECK (Category IN
        (N'Filling', N'Curing', N'Standby', N'Geophysic', N'Operation'))
);
GO

MERGE dbo.HG_CompletionPhase AS t
USING (VALUES
    -- Id                    Name                                   Category      KgPerBag Sort
    (N'PHASE_LOG1',   N'Logging Phase 1',                    N'Geophysic',  NULL,  10),
    (N'PHASE_CASRIH', N'Casing Run In Hole',                 N'Operation',  NULL,  20),
    (N'PHASE_LOG2',   N'Logging Phase 2',                    N'Geophysic',  NULL,  30),
    (N'PHASE_RODRIH', N'Injection Rods Run In Hole',         N'Operation',  NULL,  40),
    (N'PHASE_GRAVEL', N'Gravel',                             N'Filling',    25,    50),
    (N'PHASE_RODPOOH',N'Injection Rod Pull Out Of Hole',     N'Operation',  NULL,  60),
    (N'PHASE_CUREGRV',N'Standby - Gravel curing',            N'Curing',     NULL,  70),
    (N'PHASE_TOPDEP', N'Top depth measurement',              N'Operation',  NULL,  80),
    (N'PHASE_CLAY',   N'Clay Plug',                          N'Filling',    50,    90),
    (N'PHASE_CURECLY',N'Standby - Clay Plug curing',         N'Curing',     NULL, 100),
    (N'PHASE_CEMENT', N'Cement',                             N'Filling',    50,   110),
    (N'PHASE_AQFLUSH',N'AQ Flush',                           N'Operation',  NULL, 120),
    (N'PHASE_CURECEM',N'Standby - Cement curing',            N'Curing',     NULL, 130),
    (N'PHASE_LOG3',   N'Logging Phase 3',                    N'Geophysic',  NULL, 140),
    (N'PHASE_WAITDEC',N'Standby - Wait for decision',        N'Standby',    NULL, 150),
    (N'PHASE_WATERC', N'Water Circulation',                  N'Operation',  NULL, 160),
    (N'PHASE_GELCEM', N'Gel Cement',                         N'Filling',    50,   170),
    (N'PHASE_HEADCEM',N'Head Cement',                        N'Filling',    50,   180),
    (N'PHASE_CUREGEL',N'Standby - Gel & Head Cement curing', N'Curing',     NULL, 190),
    (N'PHASE_SBDRILL',N'Standby driller - Comment',          N'Standby',    NULL, 200),
    (N'PHASE_SBORANO',N'Standby Orano - Comment',            N'Standby',    NULL, 210),
    (N'PHASE_SBWEATH',N'Standby Weather - Comment',          N'Standby',    NULL, 220),
    (N'PHASE_BREAKDN',N'Breakdown - Comment',                N'Standby',    NULL, 230),
    (N'PHASE_MAINT',  N'Maintenance - Comment',              N'Standby',    NULL, 240),
    (N'PHASE_HANDWRK',N'Handwork - Comment',                 N'Standby',    NULL, 250)
) AS s (Id, Name, Category, KgPerBag, SortOrder)
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    t.Name = s.Name, t.Category = s.Category,
    t.KgPerBag = s.KgPerBag, t.SortOrder = s.SortOrder
WHEN NOT MATCHED THEN INSERT (Id, Name, Category, KgPerBag, SortOrder)
    VALUES (s.Id, s.Name, s.Category, s.KgPerBag, s.SortOrder);
GO

--------------------------------------------------------------------------------
-- LogCompletion  (one sheet per drill hole)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_LogCompletion', N'U') IS NULL
CREATE TABLE dbo.HG_LogCompletion
(
    Id              NVARCHAR(64)    NOT NULL,
    DrillHoleId     NVARCHAR(64)    NOT NULL,

    /* Sheet cell H5 - the "Start Date and Time" shown in the header. */
    StartDateTime   DATETIME2(0)    NULL,

    CreatedDate     DATETIME2(3)    NOT NULL
        CONSTRAINT DF_HG_LogCompletion_CreatedDate DEFAULT (SYSUTCDATETIME()),
    ModifiedDate    DATETIME2(3)    NULL,

    CONSTRAINT PK_HG_LogCompletion PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_HG_LogCompletion_DrillHoleId UNIQUE (DrillHoleId),
    CONSTRAINT FK_HG_LogCompletion_DrillHole FOREIGN KEY (DrillHoleId)
        REFERENCES dbo.HG_DrillHole (HoleId) ON DELETE CASCADE
);
GO

--------------------------------------------------------------------------------
-- LogCompletionRod  (the injection rod tally, left of the sheet)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_LogCompletionRod', N'U') IS NULL
CREATE TABLE dbo.HG_LogCompletionRod
(
    Id                NVARCHAR(64)  NOT NULL,
    LogCompletionId   NVARCHAR(64)  NOT NULL,

    Sequence          INT           NOT NULL
        CONSTRAINT DF_HG_LogCompletionRod_Sequence DEFAULT (1),

    /* Length of this rod. The running total is derived, never stored. */
    Length            DECIMAL(9,3)  NOT NULL
        CONSTRAINT DF_HG_LogCompletionRod_Length DEFAULT (0),

    CONSTRAINT PK_HG_LogCompletionRod PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_HG_LogCompletionRod_LogCompletion FOREIGN KEY (LogCompletionId)
        REFERENCES dbo.HG_LogCompletion (Id) ON DELETE CASCADE,
    CONSTRAINT CK_HG_LogCompletionRod_Length CHECK (Length >= 0)
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_LogCompletionRod_LogCompletionId'
                 AND object_id = OBJECT_ID(N'dbo.HG_LogCompletionRod'))
CREATE NONCLUSTERED INDEX IX_HG_LogCompletionRod_LogCompletionId
    ON dbo.HG_LogCompletionRod (LogCompletionId, Sequence);
GO

--------------------------------------------------------------------------------
-- LogCompletionEntry  (the phase log, right of the sheet)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_LogCompletionEntry', N'U') IS NULL
CREATE TABLE dbo.HG_LogCompletionEntry
(
    Id                NVARCHAR(64)    NOT NULL,
    LogCompletionId   NVARCHAR(64)    NOT NULL,

    Sequence          INT             NOT NULL
        CONSTRAINT DF_HG_LogCompletionEntry_Sequence DEFAULT (1),

    /*
      Start of the row. There is deliberately no ToDateTime: on the sheet
      the "To" column reads =F(next row), so the end of a row is the start
      of the one after it. Two stored columns could contradict each other.
    */
    FromDateTime      DATETIME2(0)    NULL,

    /* Depth of the filling column before and after this row, from ground. */
    DepthBottom       DECIMAL(9,3)    NULL,
    DepthTop          DECIMAL(9,3)    NULL,

    PhaseId           NVARCHAR(64)    NULL,

    Bags              DECIMAL(9,3)    NULL,

    /*
      Usually Bags * the phase's KgPerBag, but stored rather than computed:
      the sheet has rows that override the multiplier by hand (L16 is
      =10*25 with a different bag count in K16), and a part bag happens.
    */
    WeightKg          DECIMAL(11,3)   NULL,

    Comment           NVARCHAR(1000)  NOT NULL
        CONSTRAINT DF_HG_LogCompletionEntry_Comment DEFAULT (N''),

    CONSTRAINT PK_HG_LogCompletionEntry PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_HG_LogCompletionEntry_LogCompletion FOREIGN KEY (LogCompletionId)
        REFERENCES dbo.HG_LogCompletion (Id) ON DELETE CASCADE,
    CONSTRAINT FK_HG_LogCompletionEntry_Phase FOREIGN KEY (PhaseId)
        REFERENCES dbo.HG_CompletionPhase (Id),
    CONSTRAINT CK_HG_LogCompletionEntry_Bags CHECK (Bags IS NULL OR Bags >= 0)
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_LogCompletionEntry_LogCompletionId'
                 AND object_id = OBJECT_ID(N'dbo.HG_LogCompletionEntry'))
CREATE NONCLUSTERED INDEX IX_HG_LogCompletionEntry_LogCompletionId
    ON dbo.HG_LogCompletionEntry (LogCompletionId, Sequence);
GO

--------------------------------------------------------------------------------
-- InputReport  (one sheet per drill hole)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_InputReport', N'U') IS NULL
CREATE TABLE dbo.HG_InputReport
(
    Id                          NVARCHAR(64)    NOT NULL,
    DrillHoleId                 NVARCHAR(64)    NOT NULL,

    -- WellCAD information: depths read off the logging run ---------------
    CementPlugTopM              DECIMAL(9,3)    NULL,
    ClayPlugTopM                DECIMAL(9,3)    NULL,
    GravelTopM                  DECIMAL(9,3)    NULL,
    TopScreenRealisedM          DECIMAL(9,3)    NULL,
    BottomScreenRealisedM       DECIMAL(9,3)    NULL,

    -- Drilling summary --------------------------------------------------
    DrillingStartDateTime       DATETIME2(0)    NULL,
    DrillingEndDateTime         DATETIME2(0)    NULL,
    FinalDepthM                 DECIMAL(9,3)    NULL,

    CementPlugDensity           DECIMAL(9,3)    NULL,
    GelCementDensity            DECIMAL(9,3)    NULL,
    HeadCementDensity           DECIMAL(9,3)    NULL,

    CirculationVolumeM3         DECIMAL(9,3)    NULL,
    WaterQualityAfterCirculation NVARCHAR(200)  NOT NULL
        CONSTRAINT DF_HG_InputReport_WaterQuality DEFAULT (N''),

    -- Invoice block: refusal and penalty criteria ------------------------
    RefusalOrPenaltyCriteria    BIT             NOT NULL
        CONSTRAINT DF_HG_InputReport_Refusal DEFAULT (0),
    PenaltyLateDailyReport      BIT             NOT NULL
        CONSTRAINT DF_HG_InputReport_PenaltyLate DEFAULT (0),
    RefusalPoorSetting          BIT             NOT NULL
        CONSTRAINT DF_HG_InputReport_RefusalSetting DEFAULT (0),

    SupplyOfCementTon           DECIMAL(11,3)   NULL,
    AcceptanceDate              DATE            NULL,
    DeviationScreenM            DECIMAL(9,3)    NULL,

    CreatedDate                 DATETIME2(3)    NOT NULL
        CONSTRAINT DF_HG_InputReport_CreatedDate DEFAULT (SYSUTCDATETIME()),
    ModifiedDate                DATETIME2(3)    NULL,

    CONSTRAINT PK_HG_InputReport PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_HG_InputReport_DrillHoleId UNIQUE (DrillHoleId),
    CONSTRAINT FK_HG_InputReport_DrillHole FOREIGN KEY (DrillHoleId)
        REFERENCES dbo.HG_DrillHole (HoleId) ON DELETE CASCADE
);
GO

--------------------------------------------------------------------------------
-- InputReportDevelopment  (the development runs table)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_InputReportDevelopment', N'U') IS NULL
CREATE TABLE dbo.HG_InputReportDevelopment
(
    Id                NVARCHAR(64)    NOT NULL,
    InputReportId     NVARCHAR(64)    NOT NULL,

    Sequence          INT             NOT NULL
        CONSTRAINT DF_HG_InputReportDev_Sequence DEFAULT (1),

    [Date]            DATE            NULL,
    /* Duration is End - Start, derived on read. */
    StartTime         TIME(0)         NULL,
    EndTime           TIME(0)         NULL,

    DevelopmentType   NVARCHAR(100)   NOT NULL
        CONSTRAINT DF_HG_InputReportDev_Type DEFAULT (N''),

    PressureBar       DECIMAL(9,3)    NULL,
    ColumnDepthM      DECIMAL(9,3)    NULL,
    FlowRateM3h       DECIMAL(9,3)    NULL,

    WaterQuality      NVARCHAR(200)   NOT NULL
        CONSTRAINT DF_HG_InputReportDev_Quality DEFAULT (N''),

    /* Electrical conductivity, mS/cm. */
    EcMsCm            DECIMAL(9,3)    NULL,
    Ph                DECIMAL(9,3)    NULL,
    DecenterM         DECIMAL(9,3)    NULL,

    CONSTRAINT PK_HG_InputReportDevelopment PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_HG_InputReportDev_InputReport FOREIGN KEY (InputReportId)
        REFERENCES dbo.HG_InputReport (Id) ON DELETE CASCADE
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_InputReportDevelopment_InputReportId'
                 AND object_id = OBJECT_ID(N'dbo.HG_InputReportDevelopment'))
CREATE NONCLUSTERED INDEX IX_HG_InputReportDevelopment_InputReportId
    ON dbo.HG_InputReportDevelopment (InputReportId, Sequence);
GO

--------------------------------------------------------------------------------
-- InputReportAdditionalWork  (work requested by the customer)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_InputReportAdditionalWork', N'U') IS NULL
CREATE TABLE dbo.HG_InputReportAdditionalWork
(
    Id                NVARCHAR(64)    NOT NULL,
    InputReportId     NVARCHAR(64)    NOT NULL,

    Sequence          INT             NOT NULL
        CONSTRAINT DF_HG_InputReportWork_Sequence DEFAULT (1),

    Task              NVARCHAR(500)   NOT NULL
        CONSTRAINT DF_HG_InputReportWork_Task DEFAULT (N''),

    [Date]            DATE            NULL,
    /* Duration is End - Start, derived on read. */
    StartDateTime     DATETIME2(0)    NULL,
    EndDateTime       DATETIME2(0)    NULL,

    CONSTRAINT PK_HG_InputReportAdditionalWork PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_HG_InputReportWork_InputReport FOREIGN KEY (InputReportId)
        REFERENCES dbo.HG_InputReport (Id) ON DELETE CASCADE
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_InputReportAdditionalWork_InputReportId'
                 AND object_id = OBJECT_ID(N'dbo.HG_InputReportAdditionalWork'))
CREATE NONCLUSTERED INDEX IX_HG_InputReportAdditionalWork_InputReportId
    ON dbo.HG_InputReportAdditionalWork (InputReportId, Sequence);
GO

PRINT N'HG_LogCompletion / HG_InputReport tables created successfully.';
GO
