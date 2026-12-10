using System.Data;
using System.Security.Claims;
using System.Text.Encodings.Web;
using hydrogeology_aquire_backend.Infrastructure.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace hydrogeology_aquire_backend.Tests;

/// <summary>
/// The real app, with Windows authentication swapped for a header-driven
/// test scheme and the database swapped for a stub. Test-only.
/// </summary>
public sealed class TestApp : WebApplicationFactory<Program>
{
    public const string UserHeader = "X-Test-User";
    public const string GroupsHeader = "X-Test-Groups";

    /// <summary>When true, opening a database connection throws.</summary>
    public bool DatabaseDown { get; set; }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.UseSetting("ConnectionStrings:DefaultConnection", "unused");
        builder.UseSetting("AccessControl:Roles:Editor:0", "Overview");
        builder.UseSetting("AccessControl:Roles:Editor:1", "WellPassport.Edit");
        builder.UseSetting("AccessControl:Roles:Viewer:0", "Overview");
        builder.UseSetting("AccessControl:Users:TEST\\editor.user", "Editor");
        builder.UseSetting("AccessControl:Groups:TEST\\Viewers", "Viewer");

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<ISqlConnectionFactory>();
            services.AddSingleton<ISqlConnectionFactory>(new StubConnectionFactory(this));

            services.AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = TestAuthHandler.Scheme;
                    options.DefaultChallengeScheme = TestAuthHandler.Scheme;
                    options.DefaultScheme = TestAuthHandler.Scheme;
                })
                .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(TestAuthHandler.Scheme, _ => { });

            // Negotiate handles every request itself (multi-leg handshakes) and
            // needs Kestrel, so the in-memory test server must not see it.
            services.RemoveAll<IAuthenticationSchemeProvider>();
            services.AddSingleton<IAuthenticationSchemeProvider, WithoutNegotiate>();
        });
    }

    private sealed class WithoutNegotiate : AuthenticationSchemeProvider
    {
        public WithoutNegotiate(IOptions<AuthenticationOptions> options) : base(options)
        {
            RemoveScheme("Negotiate");
        }
    }

    private sealed class StubConnectionFactory(TestApp app) : ISqlConnectionFactory
    {
        public Task<IDbConnection> CreateOpenConnectionAsync(CancellationToken cancellationToken = default)
        {
            if (app.DatabaseDown) throw new InvalidOperationException("database is down (test)");
            return Task.FromResult<IDbConnection>(new StubConnection());
        }
    }
}

/// <summary>Authenticates only when the test header names a user.</summary>
public sealed class TestAuthHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public new const string Scheme = "Test";

    /// <summary>What Windows authentication reports as the identity's type.</summary>
    private const string WindowsAuthType = "Negotiate";

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var user = Request.Headers[TestApp.UserHeader].ToString();
        if (string.IsNullOrEmpty(user)) return Task.FromResult(AuthenticateResult.NoResult());

        var claims = new List<Claim> { new(ClaimTypes.Name, user) };
        foreach (var group in Request.Headers[TestApp.GroupsHeader].ToString()
                     .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            claims.Add(new Claim(ClaimTypes.Role, group));
        }

        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, WindowsAuthType));
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal, Scheme)));
    }
}
