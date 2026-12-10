-- SQL Server: only adds columns if missing. Existing step rows are preserved.
-- Run against the correct HydroWorkspace database after taking a backup.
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

SELECT COLUMN_NAME, DATA_TYPE, NUMERIC_PRECISION, NUMERIC_SCALE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'dbo'
  AND TABLE_NAME = 'HG_AirliftStep'
  AND COLUMN_NAME IN ('Ph', 'EcMsCm', 'TemperatureC')
ORDER BY COLUMN_NAME;
