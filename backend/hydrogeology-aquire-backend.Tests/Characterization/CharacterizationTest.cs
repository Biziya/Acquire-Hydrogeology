using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using hydrogeology_aquire_backend.Tests.Characterization.Fakes;

namespace hydrogeology_aquire_backend.Tests.Characterization;

/// <summary>One HTTP request and the snapshot it is checked against.</summary>
/// <param name="Name">Snapshot file name, without extension.</param>
/// <param name="Body">Serialized as camelCase JSON, enums as names.</param>
/// <param name="RawBody">Sent verbatim instead of <paramref name="Body"/>.</param>
/// <param name="SortCalls">For endpoints that call repositories concurrently.</param>
public sealed record Case(
    string Name,
    string Method,
    string Url,
    object? Body = null,
    string? RawBody = null,
    bool SortCalls = false)
{
    public override string ToString() => Name;
}

/// <summary>
/// Sends a <see cref="Case"/> through the real pipeline (routing, model
/// binding, filters, JSON options, problem details) and snapshots the status,
/// content type, body and every repository call the controller made.
/// </summary>
public abstract class CharacterizationTest : IClassFixture<CharacterizationApp>
{
    private readonly CharacterizationApp _app;

    protected CharacterizationTest(CharacterizationApp app)
    {
        _app = app;
    }

    protected static TheoryData<string> Names(IEnumerable<Case> cases)
    {
        var data = new TheoryData<string>();
        foreach (var c in cases) data.Add(c.Name);
        return data;
    }

    /// <summary>A sample with one change applied, for the invalid-body cases.</summary>
    protected static T With<T>(T value, Action<T> change)
    {
        change(value);
        return value;
    }

    protected async Task RunAsync(Case c)
    {
        _app.Calls.Clear();

        using var request = new HttpRequestMessage(new HttpMethod(c.Method), c.Url);
        var payload = c.RawBody ?? (c.Body is null ? null : JsonSerializer.Serialize(c.Body, c.Body.GetType(), CallLog.JsonOptions));
        if (payload is not null)
            request.Content = new StringContent(payload, Encoding.UTF8, "application/json");

        using var client = _app.CreateClient();
        using var response = await client.SendAsync(request);
        var text = await response.Content.ReadAsStringAsync();

        var document = new JsonObject
        {
            ["request"] = $"{c.Method} {c.Url}",
            ["status"] = (int)response.StatusCode,
            ["contentType"] = response.Content.Headers.ContentType?.ToString(),
            ["body"] = Snapshot.ParseBody(text),
            ["calls"] = _app.Calls.ToJson(c.SortCalls),
        };

        Snapshot.Verify(c.Name, document);
    }
}
