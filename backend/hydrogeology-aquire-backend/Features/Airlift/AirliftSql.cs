namespace hydrogeology_aquire_backend.Features.Airlift
{
    /// <summary>
    /// SQL text for <see cref="AirliftRepository"/>. The header and reception
    /// are flattened into HG_AirliftReport columns; see
    /// <see cref="AirliftReportMapper"/> for how they map to the model.
    /// </summary>
    internal static class AirliftSql
    {
        public const string SelectColumns = @"Id, DrillHoleId, AirliftTypeId,
                                            HeaderDate, HeaderWellId, HeaderStickUpM,
                                            HeaderStaticLevelBeforeM, HeaderStaticLevelAfterM,
                                            HeaderScreenTopM, HeaderScreenBottomM, HeaderTheoreticalDepthM,
                                            HeaderHoleDepthBeforeM, HeaderHoleDepthAfterM,
                                            HeaderCasingType, HeaderCasingInsideDiameterMm,
                                            HeaderScreenType, HeaderScreenInsideDiameterMm,
                                            HeaderAirColumnIsUsed, HeaderAirColumnType,
                                            HeaderAirColumnDiameterMm, HeaderAirColumnDepthM,
                                            HeaderWaterColumnIsUsed, HeaderWaterColumnType,
                                            HeaderWaterColumnDiameterMm, HeaderWaterColumnDepthM,
                                            HeaderCompressorType,
                                            ReceptionFinalDepthM, ReceptionFlowRateM3h, ReceptionWaterQuality,
                                            ReceptionSprAfterDevelopment, ReceptionSupervisor, ReceptionSupervisorId,
                                            ReceptionCompressorOperator, ReceptionHydrogeologist, ReceptionHydrogeologistId";

        public const string ListByDrillHoleId = @"
SELECT Id, DrillHoleId, HeaderDate, CreatedDate, ModifiedDate
FROM dbo.HG_AirliftReport
WHERE DrillHoleId = @DrillHoleId
ORDER BY HeaderDate DESC, CreatedDate DESC, Id DESC;";

        public const string GetById = $@"SELECT {SelectColumns}
FROM dbo.HG_AirliftReport WHERE Id = @Id;

SELECT Id, AirliftReportId, Sequence, Kind, Label, FromTime,
       PressureBar, TimeMinutes, FlowRateM3h, AirFlowRateM3h,
       Ph, EcMsCm, TemperatureC,
       WaterQuality, SampleNumber, Observation
FROM dbo.HG_AirliftStep WHERE AirliftReportId = @Id
ORDER BY Sequence;";

        /// <summary>
        /// GetById for the newest session of a hole (in ListByDrillHoleId's
        /// order), in one batch instead of the list query followed by GetById.
        /// @Id is declared NVARCHAR(4000), the type Dapper gave the @Id parameter
        /// of that second call, and both SELECTs use the one value, as before.
        /// </summary>
        public const string GetLatestByDrillHoleId = @"
DECLARE @Id NVARCHAR(4000) = (
    SELECT TOP 1 Id FROM dbo.HG_AirliftReport
    WHERE DrillHoleId = @DrillHoleId
    ORDER BY HeaderDate DESC, CreatedDate DESC, Id DESC);
" + GetById;

        public const string LockForDelete = @"
SELECT Id FROM dbo.HG_AirliftReport WITH (UPDLOCK, HOLDLOCK)
WHERE Id = @ReportId AND DrillHoleId = @DrillHoleId;";

        public const string DeleteStepsForDelete =
            "DELETE FROM dbo.HG_AirliftStep WHERE AirliftReportId = @ReportId;";

        public const string DeleteReport =
            "DELETE FROM dbo.HG_AirliftReport WHERE Id = @ReportId AND DrillHoleId = @DrillHoleId;";

        public const string Upsert = @"
MERGE dbo.HG_AirliftReport AS t
USING (SELECT @Id AS Id) AS s
    ON t.Id = s.Id
WHEN MATCHED THEN UPDATE SET
    AirliftTypeId                 = @AirliftTypeId,
    HeaderDate                   = @HeaderDate,
    HeaderWellId                 = @HeaderWellId,
    HeaderStickUpM               = @HeaderStickUpM,
    HeaderStaticLevelBeforeM     = @HeaderStaticLevelBeforeM,
    HeaderStaticLevelAfterM      = @HeaderStaticLevelAfterM,
    HeaderScreenTopM             = @HeaderScreenTopM,
    HeaderScreenBottomM          = @HeaderScreenBottomM,
    HeaderTheoreticalDepthM      = @HeaderTheoreticalDepthM,
    HeaderHoleDepthBeforeM       = @HeaderHoleDepthBeforeM,
    HeaderHoleDepthAfterM        = @HeaderHoleDepthAfterM,
    HeaderCasingType             = @HeaderCasingType,
    HeaderCasingInsideDiameterMm = @HeaderCasingInsideDiameterMm,
    HeaderScreenType             = @HeaderScreenType,
    HeaderScreenInsideDiameterMm = @HeaderScreenInsideDiameterMm,
    HeaderAirColumnIsUsed        = @HeaderAirColumnIsUsed,
    HeaderAirColumnType          = @HeaderAirColumnType,
    HeaderAirColumnDiameterMm    = @HeaderAirColumnDiameterMm,
    HeaderAirColumnDepthM        = @HeaderAirColumnDepthM,
    HeaderWaterColumnIsUsed      = @HeaderWaterColumnIsUsed,
    HeaderWaterColumnType        = @HeaderWaterColumnType,
    HeaderWaterColumnDiameterMm  = @HeaderWaterColumnDiameterMm,
    HeaderWaterColumnDepthM      = @HeaderWaterColumnDepthM,
    HeaderCompressorType         = @HeaderCompressorType,
    ReceptionFinalDepthM         = @ReceptionFinalDepthM,
    ReceptionFlowRateM3h         = @ReceptionFlowRateM3h,
    ReceptionWaterQuality        = @ReceptionWaterQuality,
    ReceptionSprAfterDevelopment = @ReceptionSprAfterDevelopment,
    ReceptionSupervisor          = @ReceptionSupervisor,
    ReceptionSupervisorId        = @ReceptionSupervisorId,
    ReceptionCompressorOperator  = @ReceptionCompressorOperator,
    ReceptionHydrogeologist      = @ReceptionHydrogeologist,
    ReceptionHydrogeologistId    = @ReceptionHydrogeologistId,
    ModifiedDate                 = SYSUTCDATETIME()
WHEN NOT MATCHED THEN INSERT (
    Id, DrillHoleId, AirliftTypeId,
    HeaderDate, HeaderWellId, HeaderStickUpM,
    HeaderStaticLevelBeforeM, HeaderStaticLevelAfterM,
    HeaderScreenTopM, HeaderScreenBottomM, HeaderTheoreticalDepthM,
    HeaderHoleDepthBeforeM, HeaderHoleDepthAfterM,
    HeaderCasingType, HeaderCasingInsideDiameterMm,
    HeaderScreenType, HeaderScreenInsideDiameterMm,
    HeaderAirColumnIsUsed, HeaderAirColumnType,
    HeaderAirColumnDiameterMm, HeaderAirColumnDepthM,
    HeaderWaterColumnIsUsed, HeaderWaterColumnType,
    HeaderWaterColumnDiameterMm, HeaderWaterColumnDepthM,
    HeaderCompressorType,
    ReceptionFinalDepthM, ReceptionFlowRateM3h, ReceptionWaterQuality,
    ReceptionSprAfterDevelopment, ReceptionSupervisor, ReceptionSupervisorId,
    ReceptionCompressorOperator, ReceptionHydrogeologist, ReceptionHydrogeologistId
) VALUES (
    @Id, @DrillHoleId, @AirliftTypeId,
    @HeaderDate, @HeaderWellId, @HeaderStickUpM,
    @HeaderStaticLevelBeforeM, @HeaderStaticLevelAfterM,
    @HeaderScreenTopM, @HeaderScreenBottomM, @HeaderTheoreticalDepthM,
    @HeaderHoleDepthBeforeM, @HeaderHoleDepthAfterM,
    @HeaderCasingType, @HeaderCasingInsideDiameterMm,
    @HeaderScreenType, @HeaderScreenInsideDiameterMm,
    @HeaderAirColumnIsUsed, @HeaderAirColumnType,
    @HeaderAirColumnDiameterMm, @HeaderAirColumnDepthM,
    @HeaderWaterColumnIsUsed, @HeaderWaterColumnType,
    @HeaderWaterColumnDiameterMm, @HeaderWaterColumnDepthM,
    @HeaderCompressorType,
    @ReceptionFinalDepthM, @ReceptionFlowRateM3h, @ReceptionWaterQuality,
    @ReceptionSprAfterDevelopment, @ReceptionSupervisor, @ReceptionSupervisorId,
    @ReceptionCompressorOperator, @ReceptionHydrogeologist, @ReceptionHydrogeologistId
);";

        public const string ExistingHole = @"
SELECT DrillHoleId FROM dbo.HG_AirliftReport WITH (UPDLOCK, HOLDLOCK)
WHERE Id = @Id;";

        public const string DeleteSteps = @"
DELETE FROM dbo.HG_AirliftStep WHERE AirliftReportId = @AirliftReportId;";

        public const string InsertStep = @"
INSERT INTO dbo.HG_AirliftStep
    (Id, AirliftReportId, Sequence, Kind, Label, FromTime,
     PressureBar, TimeMinutes, FlowRateM3h, AirFlowRateM3h,
     Ph, EcMsCm, TemperatureC,
     WaterQuality, SampleNumber, Observation)
VALUES
    (@Id, @AirliftReportId, @Sequence, @Kind, @Label, @FromTime,
     @PressureBar, @TimeMinutes, @FlowRateM3h, @AirFlowRateM3h,
     @Ph, @EcMsCm, @TemperatureC,
     @WaterQuality, @SampleNumber, @Observation);";

        /// <summary>Both people on the reception in one query; Dapper expands @Ids.</summary>
        public const string EmployeeNames = @"SELECT Id, FirstName, LastName
FROM dbo.HG_REF_Employee WHERE Id IN @Ids;";
    }
}
