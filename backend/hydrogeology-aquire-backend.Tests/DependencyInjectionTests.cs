using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

namespace hydrogeology_aquire_backend.Tests;

/// <summary>
/// The characterization tests replace every repository with a fake, so they
/// cannot notice a broken registration. This builds every controller from
/// the app's real registrations (with the stub database) instead.
/// </summary>
public class DependencyInjectionTests
{
    [Fact]
    public void Every_controller_can_be_constructed_from_the_real_registrations()
    {
        using var app = new TestApp();
        using var scope = app.Services.CreateScope();

        var controllers = typeof(Program).Assembly.GetTypes()
            .Where(type => typeof(ControllerBase).IsAssignableFrom(type) && !type.IsAbstract)
            .ToList();

        Assert.NotEmpty(controllers);
        foreach (var controller in controllers)
        {
            Assert.NotNull(ActivatorUtilities.CreateInstance(scope.ServiceProvider, controller));
        }
    }
}
