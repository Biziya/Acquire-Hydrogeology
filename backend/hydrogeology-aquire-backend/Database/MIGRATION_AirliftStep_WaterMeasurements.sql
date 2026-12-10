-- Adds nullable START/STOP water-quality measurements without touching existing data.
-- Apply on the current database BEFORE deploying the updated backend.
SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF OBJECT_ID(N'dbo.HG_AirliftStep', N'U') IS NULL
    THROW 51000, 'dbo.HG_AirliftStep does not exist.', 1;

IF COL_LENGTH(N'dbo.HG_AirliftStep', N'Ph') IS NULL
    ALTER TABLE dbo.HG_AirliftStep ADD Ph DECIMAL(9,3) NULL;

IF COL_LENGTH(N'dbo.HG_AirliftStep', N'EcMsCm') IS NULL
    ALTER TABLE dbo.HG_AirliftStep ADD EcMsCm DECIMAL(12,3) NULL;

IF COL_LENGTH(N'dbo.HG_AirliftStep', N'TemperatureC') IS NULL
    ALTER TABLE dbo.HG_AirliftStep ADD TemperatureC DECIMAL(9,3) NULL;

COMMIT TRANSACTION;
