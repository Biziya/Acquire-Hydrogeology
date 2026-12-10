/* HydroWorkspace WellCAD staged depth measurements.
   Apply after a full database backup, before deploying new backend/frontend.
   Keeps imported depths independently from HG_InputReport.
   Safe to rerun: the table is only created when absent.
*/
IF OBJECT_ID(N'dbo.HG_WellcadImport', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.HG_WellcadImport
    (
        DrillHoleId             NVARCHAR(64) NOT NULL,
        SourceWellId            NVARCHAR(64) NOT NULL,
        SourceFileName          NVARCHAR(255) NOT NULL,
        TopScreenRealisedM      DECIMAL(9,3) NULL,
        BottomScreenRealisedM   DECIMAL(9,3) NULL,
        FinalDepthM             DECIMAL(9,3) NULL,
        CementPlugTopM          DECIMAL(9,3) NULL,
        ClayPlugTopM            DECIMAL(9,3) NULL,
        GravelTopM              DECIMAL(9,3) NULL,
        ImportedAtUtc          DATETIME2(3) NOT NULL CONSTRAINT DF_HG_WellcadImport_ImportedAtUtc DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_HG_WellcadImport PRIMARY KEY (DrillHoleId)
    );
END;
GO

-- Verification only; existing HG_InputReport data is not modified by this migration.
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'HG_WellcadImport'
ORDER BY ORDINAL_POSITION;
