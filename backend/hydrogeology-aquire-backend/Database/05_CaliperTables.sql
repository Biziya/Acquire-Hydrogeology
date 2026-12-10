/*==============================================================================
  Hydrogeology Acquire - Caliper tables
  Target   : Microsoft SQL Server 2016+ (uses DROP ... IF EXISTS)
  Database : ACQMN01
  Run after: 01_CreateTables.sql

  Backs the Caliper page, which until now held its LAS import in browser
  memory only. Nothing was persisted, so the import was lost on navigation
  and the borehole volume it computes could not reach any other sheet.

  WHY THIS MATTERS BEYOND THE CALIPER PAGE
  ----------------------------------------
  The Final Report's Bulk density column is realised volume over caliper
  volume for the same interval. With no caliper data to read, the page
  currently passes a literal null for the divisor:

      bulkDensity: bulkDensity(realisedVolume, null)   -- FinalReportPage.tsx

  bulkDensity returns null whenever the divisor is falsy, so that column is
  permanently blank. These tables are what let it be filled in.

  MODELLING NOTES
  ---------------
  * Two tables, header and readings, following HG_LogCompletion /
    HG_LogCompletionEntry. One caliper log per drillhole, hence the UNIQUE
    on DrillHoleId.

  * Only measured values are stored. StepVolume and CumulativeVolume are
    computed from Depth and Caliper, and the totals on the page are sums
    over those, so storing them would create a second copy of the truth
    that could drift - the same reason Completion_Report and Final_Report
    get no tables in 04_CompletionLogTables.sql. They are derived on read.

  * IsFilled and IsEdited are provenance, not derived values. IsFilled
    records that the LAS held the null marker (-999.25) and the app
    supplied a value; IsEdited records that a person changed the imported
    value. Neither can be recomputed once the original LAS is gone, so
    both are stored. "Reset to imported" needs ImportedCaliper for the
    same reason.

  * IsSeed marks the synthetic first row, which exists only to give the
    first real step a previous depth. It is stored so a reload reproduces
    the table exactly rather than recomputing a row that was never in the
    LAS file.

  * Depths and diameters are DECIMAL(9,3) to match every other depth
    column in the schema. Caliper readings are in millimetres, depths in
    metres, volumes in litres - the units the masterfile uses.

  * A LAS file can run to several thousand rows per hole, so the readings
    table carries a clustered index on (CaliperLogId, Depth) rather than
    on Id: reads are always "every reading for this log, in depth order",
    never "this one reading".
==============================================================================*/

SET NOCOUNT ON;
GO

--------------------------------------------------------------------------------
-- Drop in child-to-parent order
--------------------------------------------------------------------------------
DROP TABLE IF EXISTS dbo.HG_CaliperReading;
DROP TABLE IF EXISTS dbo.HG_CaliperLog;
GO

--------------------------------------------------------------------------------
-- CaliperLog  (one per drillhole - the import and its parameters)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_CaliperLog', N'U') IS NULL
CREATE TABLE dbo.HG_CaliperLog
(
    Id                  NVARCHAR(64)    NOT NULL,
    DrillHoleId         NVARCHAR(64)    NOT NULL,

    /*
      Provenance of the import. Kept so a reviewer can tell which file
      produced these numbers without having to find the LAS again.
    */
    FileName            NVARCHAR(260)   NULL,
    WellName            NVARCHAR(200)   NULL,
    Company             NVARCHAR(200)   NULL,
    Field               NVARCHAR(200)   NULL,

    /* The LAS header's own date, as written - not parsed. Formats vary
       between logging contractors and a bad parse would lose the value. */
    LasDate             NVARCHAR(100)   NULL,

    /* The curve the caliper was read from, e.g. "CAL" or "CALI". A LAS
       may carry several; this records which one was used. */
    CaliperCurve        NVARCHAR(100)   NULL,

    /* The null marker declared in the LAS, normally -999.25. Stored
       because it is what IsFilled was decided against. */
    NullValue           DECIMAL(12,4)   NULL
        CONSTRAINT DF_HG_CaliperLog_NullValue DEFAULT (-999.25),

    /*
      Parameters the page computes the theoretical and annular volumes
      from. Prefilled from General Info but editable on the Caliper page,
      so they are stored per log rather than read back from the hole -
      the volumes must stay reproducible even if General Info changes.
    */
    BitDiameterMm       DECIMAL(9,3)    NULL,
    FinalDepthM         DECIMAL(9,3)    NULL,
    CasingVolumeL       DECIMAL(12,3)   NULL,

    ImportedDate        DATETIME2(3)    NULL,

    CreatedDate         DATETIME2(3)    NOT NULL
        CONSTRAINT DF_HG_CaliperLog_CreatedDate DEFAULT (SYSUTCDATETIME()),
    ModifiedDate        DATETIME2(3)    NULL,

    CONSTRAINT PK_HG_CaliperLog PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UQ_HG_CaliperLog_DrillHoleId UNIQUE (DrillHoleId),
    CONSTRAINT FK_HG_CaliperLog_DrillHole FOREIGN KEY (DrillHoleId)
        REFERENCES dbo.HG_DrillHole (HoleId) ON DELETE CASCADE,

    CONSTRAINT CK_HG_CaliperLog_BitDiameterMm
        CHECK (BitDiameterMm IS NULL OR BitDiameterMm > 0),
    CONSTRAINT CK_HG_CaliperLog_FinalDepthM
        CHECK (FinalDepthM IS NULL OR FinalDepthM >= 0),
    CONSTRAINT CK_HG_CaliperLog_CasingVolumeL
        CHECK (CasingVolumeL IS NULL OR CasingVolumeL >= 0)
);
GO

--------------------------------------------------------------------------------
-- CaliperReading  (one row per depth step of the log)
--------------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.HG_CaliperReading', N'U') IS NULL
CREATE TABLE dbo.HG_CaliperReading
(
    Id                  NVARCHAR(64)    NOT NULL,
    CaliperLogId        NVARCHAR(64)    NOT NULL,

    /* Metres below ground. Ordered on, hence part of the clustered key. */
    Depth               DECIMAL(9,3)    NOT NULL,

    /* Millimetres. Null is a genuine gap the app has not filled. */
    Caliper             DECIMAL(9,3)    NULL,

    /*
      The value as it came out of the LAS, before any edit. "Reset to
      imported" restores from this, so it must survive a save - that is
      what makes the reset button work across sessions rather than only
      until the page is left.
    */
    ImportedCaliper     DECIMAL(9,3)    NULL,

    /* The LAS held the null marker here and the app supplied a value. */
    IsFilled            BIT             NOT NULL
        CONSTRAINT DF_HG_CaliperReading_IsFilled DEFAULT (0),

    /* A person changed the imported value. */
    IsEdited            BIT             NOT NULL
        CONSTRAINT DF_HG_CaliperReading_IsEdited DEFAULT (0),

    /* The synthetic first row, which carries no measurement of its own
       and exists only to give the first real step a previous depth. */
    IsSeed              BIT             NOT NULL
        CONSTRAINT DF_HG_CaliperReading_IsSeed DEFAULT (0),

    CONSTRAINT PK_HG_CaliperReading PRIMARY KEY NONCLUSTERED (Id),
    CONSTRAINT FK_HG_CaliperReading_CaliperLog FOREIGN KEY (CaliperLogId)
        REFERENCES dbo.HG_CaliperLog (Id) ON DELETE CASCADE,

    CONSTRAINT CK_HG_CaliperReading_Depth
        CHECK (Depth >= 0),
    CONSTRAINT CK_HG_CaliperReading_Caliper
        CHECK (Caliper IS NULL OR Caliper > 0),
    CONSTRAINT CK_HG_CaliperReading_ImportedCaliper
        CHECK (ImportedCaliper IS NULL OR ImportedCaliper > 0)
);
GO

/*
  Reads are always "every reading for this log, in depth order", so the
  rows are physically stored that way. The primary key is nonclustered
  above to leave the clustered key free for this.

  UNIQUE here is what enforces one reading per depth per log: a LAS with
  a repeated depth is malformed, and silently keeping both would
  double-count its volume into every total on the page. A separate
  UNIQUE constraint on the same two columns would build a second index
  for no benefit, so the index does both jobs.
*/
IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_HG_CaliperReading_CaliperLogId_Depth'
                 AND object_id = OBJECT_ID(N'dbo.HG_CaliperReading'))
CREATE UNIQUE CLUSTERED INDEX IX_HG_CaliperReading_CaliperLogId_Depth
    ON dbo.HG_CaliperReading (CaliperLogId, Depth);
GO

PRINT N'HG_CaliperLog / HG_CaliperReading tables created successfully.';
GO
