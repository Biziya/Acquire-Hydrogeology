/* Backup database before deployment. Run BEFORE new backend deployment.
   Preserve all original values in the renamed Legacy text column.
   Convert only ISO yyyy-MM-dd and dd/MM/yyyy; review remaining values. */
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.HG_AirliftReport', N'U') IS NULL
    THROW 51000, 'HG_AirliftReport does not exist.', 1;
BEGIN TRY
 BEGIN TRANSACTION;
 IF COL_LENGTH('dbo.HG_AirliftReport', 'ReceptionSprAfterDevelopmentLegacy') IS NULL
    AND EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.HG_AirliftReport') AND name = N'ReceptionSprAfterDevelopment' AND system_type_id IN (167,175,231,239))
 BEGIN
    EXEC sys.sp_rename N'dbo.HG_AirliftReport.ReceptionSprAfterDevelopment', N'ReceptionSprAfterDevelopmentLegacy', 'COLUMN';
 END;
 IF COL_LENGTH('dbo.HG_AirliftReport', 'ReceptionSprAfterDevelopment') IS NULL
 BEGIN
    ALTER TABLE dbo.HG_AirliftReport ADD ReceptionSprAfterDevelopment DATE NULL;
 END;
 IF COL_LENGTH('dbo.HG_AirliftReport', 'ReceptionSprAfterDevelopmentLegacy') IS NOT NULL
 BEGIN
   EXEC sys.sp_executesql N'
    UPDATE dbo.HG_AirliftReport
    SET ReceptionSprAfterDevelopment = COALESCE(
      TRY_CONVERT(date, NULLIF(LTRIM(RTRIM(ReceptionSprAfterDevelopmentLegacy)), N''''), 23),
      TRY_CONVERT(date, NULLIF(LTRIM(RTRIM(ReceptionSprAfterDevelopmentLegacy)), N''''), 103)
    )
    WHERE ReceptionSprAfterDevelopment IS NULL;';
 END;
 COMMIT TRANSACTION;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
 THROW;
END CATCH;
-- Review values that could not be migrated (no original data is removed):
IF COL_LENGTH('dbo.HG_AirliftReport', 'ReceptionSprAfterDevelopmentLegacy') IS NOT NULL
 EXEC sys.sp_executesql N'
 SELECT Id, DrillHoleId, ReceptionSprAfterDevelopmentLegacy
 FROM dbo.HG_AirliftReport
 WHERE NULLIF(LTRIM(RTRIM(ReceptionSprAfterDevelopmentLegacy)), N'''') IS NOT NULL
 AND ReceptionSprAfterDevelopment IS NULL;';
