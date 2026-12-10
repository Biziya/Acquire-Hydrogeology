using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace hydrogeology_aquire_backend.Tests;

public class EndpointTests : IDisposable
{
    private readonly TestApp _app = new();

    public void Dispose() => _app.Dispose();

    private HttpClient Client(string? user = null, string? groups = null)
    {
        var client = _app.CreateClient();
        if (user is not null) client.DefaultRequestHeaders.Add(TestApp.UserHeader, user);
        if (groups is not null) client.DefaultRequestHeaders.Add(TestApp.GroupsHeader, groups);
        return client;
    }

    [Fact]
    public async Task Health_is_200_without_authentication()
    {
        var response = await Client().GetAsync("/api/Health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.CacheControl?.NoStore);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("ok", body.GetProperty("status").GetString());
        Assert.Equal("1.0.0", body.GetProperty("apiVersion").GetString());
        var serverTime = body.GetProperty("serverTime").GetDateTime();
        Assert.True(Math.Abs((DateTime.UtcNow - serverTime.ToUniversalTime()).TotalSeconds) < 30);
    }

    [Fact]
    public async Task Health_is_degraded_but_200_when_the_database_is_down()
    {
        _app.DatabaseDown = true;

        var response = await Client().GetAsync("/api/Health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("degraded", body.GetProperty("status").GetString());
    }

    [Fact]
    public async Task Me_is_401_without_authentication_and_leaks_no_user_data()
    {
        var response = await Client().GetAsync("/api/User/Me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        var text = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("username", text, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("permissions", text, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Me_returns_the_authenticated_identity_and_its_role()
    {
        var before = DateTime.UtcNow.AddSeconds(-1);
        var response = await Client(user: "TEST\\editor.user").GetAsync("/api/User/Me");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.CacheControl?.NoStore);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("TEST", body.GetProperty("domain").GetString());
        Assert.Equal("TEST\\editor.user", body.GetProperty("username").GetString());
        Assert.Equal("editor.user", body.GetProperty("displayName").GetString());
        Assert.Equal("Editor", body.GetProperty("role").GetString());
        Assert.Equal(
            new[] { "Overview", "WellPassport.Edit" },
            body.GetProperty("permissions").EnumerateArray().Select(p => p.GetString()).ToArray());
        Assert.Equal("Windows Authentication", body.GetProperty("authMethod").GetString());

        var verifiedAt = body.GetProperty("verifiedAt").GetDateTime().ToUniversalTime();
        Assert.InRange(verifiedAt, before, DateTime.UtcNow.AddSeconds(1));
    }

    [Fact]
    public async Task Me_ignores_identity_supplied_in_the_query_string()
    {
        var response = await Client(user: "TEST\\editor.user")
            .GetAsync("/api/User/Me?username=TEST%5Cadmin&domain=OTHER");

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("TEST\\editor.user", body.GetProperty("username").GetString());
        Assert.Equal("TEST", body.GetProperty("domain").GetString());
    }

    [Fact]
    public async Task A_user_entry_beats_a_group_entry()
    {
        var body = await Client(user: "TEST\\editor.user", groups: "TEST\\Viewers")
            .GetFromJsonAsync<JsonElement>("/api/User/Me");

        Assert.Equal("Editor", body.GetProperty("role").GetString());
    }

    [Fact]
    public async Task A_group_entry_applies_when_the_user_has_none()
    {
        var body = await Client(user: "TEST\\someone", groups: "test\\viewers")
            .GetFromJsonAsync<JsonElement>("/api/User/Me");

        Assert.Equal("Viewer", body.GetProperty("role").GetString());
        Assert.Equal(new[] { "Overview" },
            body.GetProperty("permissions").EnumerateArray().Select(p => p.GetString()).ToArray());
    }

    [Fact]
    public async Task An_unmapped_user_gets_no_role_and_no_permissions()
    {
        var body = await Client(user: "TEST\\stranger").GetFromJsonAsync<JsonElement>("/api/User/Me");

        Assert.Equal("None", body.GetProperty("role").GetString());
        Assert.Equal(0, body.GetProperty("permissions").GetArrayLength());
    }
}
