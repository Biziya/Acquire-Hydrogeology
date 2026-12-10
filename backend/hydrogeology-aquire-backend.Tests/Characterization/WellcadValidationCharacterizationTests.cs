namespace hydrogeology_aquire_backend.Tests.Characterization;

/// <summary>
/// WellcadImport's validation paths only: each returns before the controller
/// touches the database, so no fake is involved.
/// </summary>
public sealed class WellcadValidationCharacterizationTests(CharacterizationApp app) : CharacterizationTest(app)
{
    private const string Url = "/api/WellcadImport/SaveSelectedFields";

    private static Case Post(string name, string body) => new($"Wellcad.SaveSelectedFields.{name}", "POST", Url, RawBody: body);

    private static readonly Case[] All =
    {
        new("Wellcad.GetSavedWellcadFields.400", "GET", "/api/WellcadImport/GetSavedWellcadFields/%20"),
        Post("NullBody", "null"),
        Post("MissingIds", """{"drillHoleId":"","sourceWellId":"W1","fields":{"finalDepthM":1}}"""),
        Post("MissingSourceWell", """{"drillHoleId":"DH-001","sourceWellId":"  ","fields":{"finalDepthM":1}}"""),
        Post("TooLong", $$$"""{"drillHoleId":"{{{new string('A', 65)}}}","sourceWellId":"A","fields":{"finalDepthM":1}}"""),
        Post("FileNameTooLong", $$$"""{"drillHoleId":"DH-001","sourceWellId":"DH-001","sourceFileName":"{{{new string('f', 256)}}}","fields":{"finalDepthM":1}}"""),
        Post("Mismatch", """{"drillHoleId":"DH-001","sourceWellId":"DH-002","fields":{"finalDepthM":1}}"""),
        Post("NoFields", """{"drillHoleId":"DH-001","sourceWellId":"dh-001_","fields":{}}"""),
        Post("NullFields", """{"drillHoleId":"DH-001","sourceWellId":"DH-001","fields":null}"""),
        Post("TooManyFields", """{"drillHoleId":"DH-001","sourceWellId":"DH-001","fields":{"a":1,"b":2,"c":3,"d":4,"e":5,"f":6,"g":7}}"""),
        Post("UnsupportedField", """{"drillHoleId":"DH-001","sourceWellId":"DH-001","fields":{"FinalDepthM":1}}"""),
        Post("Negative", """{"drillHoleId":"DH-001","sourceWellId":"DH-001","fields":{"gravelTopM":-0.1}}"""),
        Post("TooDeep", """{"drillHoleId":"DH-001","sourceWellId":"DH-001","fields":{"gravelTopM":1000000}}"""),
        Post("ScreenInverted", """{"drillHoleId":"DH-001","sourceWellId":"DH-001","fields":{"topScreenRealisedM":90,"bottomScreenRealisedM":90}}"""),
    };

    public static TheoryData<string> Cases => Names(All);

    [Theory]
    [MemberData(nameof(Cases))]
    public Task Endpoint(string name) => RunAsync(All.Single(c => c.Name == name));
}
