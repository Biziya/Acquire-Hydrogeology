-- Add a nullable temperature measurement to Input Report development rows.
-- Existing rows and their values remain unchanged (new values are NULL).
-- Apply before deploying the Input Report backend that reads TemperatureC.
SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF OBJECT_ID(N'dbo.HG_InputReportDevelopment', N'U') IS NULL
BEGIN
    THROW 51001, 'Missing dbo.HG_InputReportDevelopment. Run the base schema first.', 1;
END;

IF COL_LENGTH(N'dbo.HG_InputReportDevelopment', N'TemperatureC') IS NULL
BEGIN
    ALTER TABLE dbo.HG_InputReportDevelopment
      ADD TemperatureC DECIMAL(9,3) NULL;
END;

COMMIT TRANSACTION;
