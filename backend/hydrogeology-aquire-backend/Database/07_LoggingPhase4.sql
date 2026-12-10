--------------------------------------------------------------------------------
-- Logging phase 4: the geophysical run made after completion.
-- One per hole, so it lives on the input report beside the development
-- runs rather than in a table of its own.
--------------------------------------------------------------------------------
IF COL_LENGTH(N'dbo.HG_InputReport', N'LoggingPhase4Date') IS NULL
    ALTER TABLE dbo.HG_InputReport ADD LoggingPhase4Date DATE NULL;
GO

IF COL_LENGTH(N'dbo.HG_InputReport', N'LoggingPhase4Spr') IS NULL
    ALTER TABLE dbo.HG_InputReport ADD LoggingPhase4Spr DECIMAL(11,3) NULL;
GO

IF COL_LENGTH(N'dbo.HG_InputReport', N'LoggingPhase4Dll3') IS NULL
    ALTER TABLE dbo.HG_InputReport ADD LoggingPhase4Dll3 DECIMAL(11,3) NULL;
GO

--------------------------------------------------------------------------------
-- Whether the hole is reamed at all.
-- Nullable, like IsCoring: a record written before this column existed
-- has no answer, which is different from a deliberate "no".
--------------------------------------------------------------------------------
IF COL_LENGTH(N'dbo.HG_GeneralInfo', N'IsReaming') IS NULL
    ALTER TABLE dbo.HG_GeneralInfo ADD IsReaming BIT NULL;
GO