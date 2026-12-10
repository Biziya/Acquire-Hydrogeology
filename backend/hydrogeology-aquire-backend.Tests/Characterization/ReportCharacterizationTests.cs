using static hydrogeology_aquire_backend.Tests.Characterization.Fakes.Samples;
using hydrogeology_aquire_backend.Features.Caliper;

namespace hydrogeology_aquire_backend.Tests.Characterization;

/// <summary>Airlift, InputReport, LogCompletion, Caliper.</summary>
public sealed class ReportCharacterizationTests(CharacterizationApp app) : CharacterizationTest(app)
{
    private static readonly Case[] All =
    {
        new("Airlift.ListAirliftReportsByDrillHoleId", "GET", $"/api/Airlift/ListAirliftReportsByDrillHoleId/{HoleId}"),
        new("Airlift.ListAirliftReportsByDrillHoleId.Empty", "GET", $"/api/Airlift/ListAirliftReportsByDrillHoleId/{MissingHoleId}"),
        new("Airlift.GetAirliftReportById", "GET", $"/api/Airlift/GetAirliftReportById/{AirliftReportId}"),
        new("Airlift.GetAirliftReportById.404", "GET", "/api/Airlift/GetAirliftReportById/AL-404"),
        new("Airlift.GetAirliftReportByDrillholeId", "GET", $"/api/Airlift/GetAirliftReportByDrillholeId/{HoleId}"),
        new("Airlift.GetAirliftReportByDrillholeId.404", "GET", $"/api/Airlift/GetAirliftReportByDrillholeId/{MissingHoleId}"),
        new("Airlift.DeleteAirliftReport", "DELETE", $"/api/Airlift/DeleteAirliftReport/{HoleId}/{AirliftReportId}"),
        new("Airlift.DeleteAirliftReport.404", "DELETE", $"/api/Airlift/DeleteAirliftReport/{OtherHoleId}/{AirliftReportId}"),
        new("Airlift.DeleteAirliftReport.400", "DELETE", $"/api/Airlift/DeleteAirliftReport/%20/{AirliftReportId}"),
        new("Airlift.UpdateAirliftReport", "PUT", "/api/Airlift/UpdateAirliftReport", AirliftReport()),
        new("Airlift.UpdateAirliftReport.400", "PUT", "/api/Airlift/UpdateAirliftReport",
            With(AirliftReport(), a => a.DrillHoleId = "")),
        new("Airlift.UpdateAirliftReport.ArgumentException", "PUT", "/api/Airlift/UpdateAirliftReport", AirliftReport("TRIPLE")),
        new("Airlift.UpdateAirliftReport.MinimalBody", "PUT", "/api/Airlift/UpdateAirliftReport",
            RawBody: "{\"id\":\"AL-009\",\"drillHoleId\":\"DH-001\"}"),

        new("InputReport.GetInputReportByDrillholeId", "GET", $"/api/InputReport/GetInputReportByDrillholeId/{HoleId}"),
        new("InputReport.GetInputReportByDrillholeId.404", "GET", $"/api/InputReport/GetInputReportByDrillholeId/{MissingHoleId}"),
        new("InputReport.UpdateInputReport", "PUT", "/api/InputReport/UpdateInputReport", InputReport()),
        new("InputReport.UpdateInputReport.400", "PUT", "/api/InputReport/UpdateInputReport",
            With(InputReport(), r => r.DrillHoleId = " ")),

        new("LogCompletion.GetLogCompletionByDrillholeId", "GET", $"/api/LogCompletion/GetLogCompletionByDrillholeId/{HoleId}"),
        new("LogCompletion.GetLogCompletionByDrillholeId.404", "GET", $"/api/LogCompletion/GetLogCompletionByDrillholeId/{MissingHoleId}"),
        new("LogCompletion.UpdateLogCompletion", "PUT", "/api/LogCompletion/UpdateLogCompletion", LogCompletion()),
        new("LogCompletion.UpdateLogCompletion.400", "PUT", "/api/LogCompletion/UpdateLogCompletion",
            With(LogCompletion(), l => l.DrillHoleId = "")),

        new("Caliper.GetCaliperLogByDrillholeId", "GET", $"/api/Caliper/GetCaliperLogByDrillholeId/{HoleId}"),
        new("Caliper.GetCaliperLogByDrillholeId.404", "GET", $"/api/Caliper/GetCaliperLogByDrillholeId/{MissingHoleId}"),
        new("Caliper.UpdateCaliperLog", "PUT", "/api/Caliper/UpdateCaliperLog", CaliperLog()),
        new("Caliper.UpdateCaliperLog.400", "PUT", "/api/Caliper/UpdateCaliperLog",
            With(CaliperLog(), l => l.DrillHoleId = "")),
        new("Caliper.UpdateCaliperLog.NegativeDepth", "PUT", "/api/Caliper/UpdateCaliperLog",
            With(CaliperLog(), l => l.Readings.Add(new CaliperReading { Id = "CR-9", Depth = -1.5m }))),
        new("Caliper.DeleteCaliperLog", "DELETE", $"/api/Caliper/DeleteCaliperLog/{HoleId}"),
        new("Caliper.DeleteCaliperLog.404", "DELETE", $"/api/Caliper/DeleteCaliperLog/{MissingHoleId}"),
    };

    public static TheoryData<string> Cases => Names(All);

    [Theory]
    [MemberData(nameof(Cases))]
    public Task Endpoint(string name) => RunAsync(All.Single(c => c.Name == name));
}
