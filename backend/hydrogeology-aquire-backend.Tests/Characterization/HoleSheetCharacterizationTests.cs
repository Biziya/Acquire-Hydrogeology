using hydrogeology_aquire_backend.Tests.Characterization.Fakes;
using static hydrogeology_aquire_backend.Tests.Characterization.Fakes.Samples;

namespace hydrogeology_aquire_backend.Tests.Characterization;

/// <summary>Project, DrillHole, GeneralInfo, LithologyLayer, TubingInstruction, CompletionInstruction.</summary>
public sealed class HoleSheetCharacterizationTests(CharacterizationApp app) : CharacterizationTest(app)
{
    private static readonly Case[] All =
    {
        new("Project.GetProjects", "GET", "/api/Project/GetProjects"),
        new("Project.GetProjectByHoleId", "GET", $"/api/Project/GetProjectByHoleId/{HoleId}"),
        new("Project.GetProjectByHoleId.404", "GET", $"/api/Project/GetProjectByHoleId/{MissingHoleId}"),

        new("DrillHole.GetDrillHolesByProject", "GET", $"/api/DrillHole/GetDrillHolesByProject/{ProjectId}"),
        new("DrillHole.GetDrillHolesByProject.Empty", "GET", "/api/DrillHole/GetDrillHolesByProject/NOPE"),
        new("DrillHole.GetDrillHoleById", "GET", $"/api/DrillHole/GetDrillHoleById/{HoleId}"),
        new("DrillHole.GetDrillHoleById.404", "GET", $"/api/DrillHole/GetDrillHoleById/{MissingHoleId}"),

        new("GeneralInfo.GetGeneralInfo", "GET", $"/api/GeneralInfo/GetGeneralInfo/{HoleId}"),
        new("GeneralInfo.GetGeneralInfo.404", "GET", $"/api/GeneralInfo/GetGeneralInfo/{MissingHoleId}"),
        new("GeneralInfo.SaveGeneralInfo", "POST", "/api/GeneralInfo/SaveGeneralInfo", GeneralInfo()),
        new("GeneralInfo.SaveGeneralInfo.400", "POST", "/api/GeneralInfo/SaveGeneralInfo",
            With(GeneralInfo(), g => g.DrillHoleId = " ")),
        new("GeneralInfo.SaveGeneralInfo.EmptyBody", "POST", "/api/GeneralInfo/SaveGeneralInfo", RawBody: ""),

        new("LithologyLayer.GetLithologyLayersByDrillholeId", "GET", $"/api/LithologyLayer/GetLithologyLayersByDrillholeId/{HoleId}"),
        new("LithologyLayer.GetLithologyLayersByDrillholeId.Empty", "GET", $"/api/LithologyLayer/GetLithologyLayersByDrillholeId/{MissingHoleId}"),
        new("LithologyLayer.UpdateByDrillHoleId", "PUT", $"/api/LithologyLayer/UpdateByDrillHoleId/{HoleId}",
            With(LithologyLayers(), layers => layers[1].DrillHoleId = OtherHoleId)),
        new("LithologyLayer.UpdateByDrillHoleId.EmptyList", "PUT", $"/api/LithologyLayer/UpdateByDrillHoleId/{HoleId}", RawBody: "[]"),
        new("LithologyLayer.UpdateByDrillHoleId.400", "PUT", "/api/LithologyLayer/UpdateByDrillHoleId/%20", RawBody: "[]"),

        new("TubingInstruction.GetTubingInstructions", "GET", "/api/TubingInstruction/GetTubingInstructions"),
        new("TubingInstruction.GetTubingInstructionsByDrillholeId", "GET", $"/api/TubingInstruction/GetTubingInstructionsByDrillholeId/{HoleId}"),
        new("TubingInstruction.GetTubingInstructionsByDrillholeId.404", "GET", $"/api/TubingInstruction/GetTubingInstructionsByDrillholeId/{MissingHoleId}"),
        new("TubingInstruction.UpdateTubingInstruction", "PUT", "/api/TubingInstruction/UpdateTubingInstruction", TubingInstruction()),
        new("TubingInstruction.UpdateTubingInstruction.400", "PUT", "/api/TubingInstruction/UpdateTubingInstruction",
            With(TubingInstruction(), t => t.DrillHoleId = "")),

        new("CompletionInstruction.GetCompletionInstructions", "GET", $"/api/CompletionInstruction/GetCompletionInstructions/{HoleId}"),
        new("CompletionInstruction.GetCompletionInstructions.404", "GET", $"/api/CompletionInstruction/GetCompletionInstructions/{MissingHoleId}"),
        new("CompletionInstruction.UpdateCompletionInstruction", "PUT", "/api/CompletionInstruction/UpdateCompletionInstruction", CompletionInstruction()),
        new("CompletionInstruction.UpdateCompletionInstruction.400", "PUT", "/api/CompletionInstruction/UpdateCompletionInstruction",
            With(CompletionInstruction(), c => c.DrillHoleId = "")),
    };

    public static TheoryData<string> Cases => Names(All);

    [Theory]
    [MemberData(nameof(Cases))]
    public Task Endpoint(string name) => RunAsync(All.Single(c => c.Name == name));
}
