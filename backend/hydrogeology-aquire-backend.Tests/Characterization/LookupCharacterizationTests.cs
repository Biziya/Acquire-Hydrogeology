using static hydrogeology_aquire_backend.Tests.Characterization.Fakes.Samples;

namespace hydrogeology_aquire_backend.Tests.Characterization;

/// <summary>ReferenceData, ReferenceTable, Summary.</summary>
public sealed class LookupCharacterizationTests(CharacterizationApp app) : CharacterizationTest(app)
{
    private static Case Save(string name, string key, string body) =>
        new($"ReferenceTable.SaveRow.{name}", "PUT", $"/api/ReferenceTable/SaveRow/{key}", RawBody: body);

    private static readonly Case[] All =
    {
        new("ReferenceData.GetAll", "GET", "/api/ReferenceData/GetAll"),

        new("ReferenceTable.GetDefinitions", "GET", "/api/ReferenceTable/GetDefinitions"),
        new("ReferenceTable.GetRows", "GET", "/api/ReferenceTable/GetRows/drilling-diameters"),
        new("ReferenceTable.GetRows.TrimmedColumns", "GET", "/api/ReferenceTable/GetRows/core-sizes"),
        new("ReferenceTable.GetRows.MissingTable", "GET", "/api/ReferenceTable/GetRows/airlift-types"),
        new("ReferenceTable.GetRows.UnknownKey", "GET", "/api/ReferenceTable/GetRows/no-such-table"),

        Save("Update", "drilling-diameters",
            """{"id":"D-311","values":{"Diameter":"12 1/4","DiameterMm":311.15,"LitresPerMetre":"76.04","Usage":"both","SortOrder":3,"Ignored":"x"}}"""),
        Save("InsertGeneratesId", "screen-slots", """{"id":"","values":{"Name":"1.0"}}"""),
        Save("InsertIdentity", "employees",
            """{"values":{"FirstName":"Ann","LastName":"Bold","Position":null,"DepartmentId":"","Phone":"1","Email":"a@b.test"}}"""),
        Save("ClearedNumber", "tubing-sizes", """{"id":"TS-1","values":{"NominalDn":"","InsideMm":null,"SortOrder":true}}"""),
        Save("Required", "clients", """{"id":"CL-1","values":{"Name":"  "}}"""),
        Save("TooLong", "drilling-diameters", $$$"""{"id":"D-1","values":{"Diameter":"{{{new string('x', 51)}}}"}}"""),
        Save("NotAnOption", "drilling-diameters", """{"id":"D-1","values":{"Usage":"coring"}}"""),
        Save("NotANumber", "drilling-diameters", """{"id":"D-1","values":{"DiameterMm":"abc","SortOrder":1.5}}"""),
        Save("RequiredNumberNull", "drilling-diameters", """{"id":"D-1","values":{"Diameter":null}}"""),
        Save("ReadOnlyNewRow", "settings", """{"id":null,"values":{"Name":"New"}}"""),
        Save("ReadOnlyExistingRow", "settings", """{"id":"S-1","values":{"Name":"Pi","NumericValue":3.14}}"""),
        Save("TrimmedTableNewRow", "core-sizes", """{"values":{"Name":"HQ"}}"""),
        Save("RepositoryReturnsNull", "clients", """{"id":"missing","values":{"Name":"Gone"}}"""),
        Save("UnknownKey", "no-such-table", """{"id":"x","values":{}}"""),

        new("ReferenceTable.DeleteRow", "DELETE", "/api/ReferenceTable/DeleteRow/screen-slots/R1"),
        new("ReferenceTable.DeleteRow.404", "DELETE", "/api/ReferenceTable/DeleteRow/screen-slots/R9"),
        new("ReferenceTable.DeleteRow.NotAllowed", "DELETE", "/api/ReferenceTable/DeleteRow/clients/R1"),
        new("ReferenceTable.DeleteRow.UnknownKey", "DELETE", "/api/ReferenceTable/DeleteRow/no-such-table/R1"),

        new("Summary.GetRows", "GET", $"/api/Summary/GetRows?holeIds={HoleId}&holeIds={MissingHoleId}", SortCalls: true),
        new("Summary.GetRows.NoIds", "GET", "/api/Summary/GetRows"),
        new("Summary.GetRows.Duplicate", "GET", $"/api/Summary/GetRows?holeIds={HoleId}&holeIds={HoleId}"),
        new("Summary.GetRows.Blank", "GET", $"/api/Summary/GetRows?holeIds={HoleId}&holeIds=%20"),
        new("Summary.GetRows.TooMany", "GET",
            "/api/Summary/GetRows?" + string.Join("&", Enumerable.Range(1, 21).Select(i => $"holeIds=H{i}"))),
    };

    public static TheoryData<string> Cases => Names(All);

    [Theory]
    [MemberData(nameof(Cases))]
    public Task Endpoint(string name) => RunAsync(All.Single(c => c.Name == name));
}
