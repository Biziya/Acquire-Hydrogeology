using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using hydrogeology_aquire_backend.Features.Airlift;
using hydrogeology_aquire_backend.Features.Caliper;
using hydrogeology_aquire_backend.Features.CompletionInstruction;
using hydrogeology_aquire_backend.Features.DrillHole;
using hydrogeology_aquire_backend.Features.GeneralInfo;
using hydrogeology_aquire_backend.Features.InputReport;
using hydrogeology_aquire_backend.Features.LithologyLayer;
using hydrogeology_aquire_backend.Features.LogCompletion;
using hydrogeology_aquire_backend.Features.Project;
using hydrogeology_aquire_backend.Features.ReferenceData;
using hydrogeology_aquire_backend.Features.ReferenceTables;
using hydrogeology_aquire_backend.Features.WellcadImport;
using hydrogeology_aquire_backend.Features.TubingInstruction;
using hydrogeology_aquire_backend.Tests.Characterization.Fakes;

namespace hydrogeology_aquire_backend.Tests.Characterization;

/// <summary>
/// <see cref="TestApp"/> with every repository replaced by a fake that
/// returns fixed data and records what it was called with. Shared by the
/// tests of one class; <see cref="CharacterizationTest"/> clears the call
/// log before each test.
/// </summary>
public sealed class CharacterizationApp : IDisposable
{
    private readonly TestApp _inner = new();
    private readonly WebApplicationFactory<Program> _factory;

    public CallLog Calls { get; } = new();

    public CharacterizationApp()
    {
        _factory = _inner.WithWebHostBuilder(builder =>
            builder.ConfigureTestServices(services =>
            {
                Replace<IProjectRepository>(services, new FakeProjectRepository(Calls));
                Replace<IDrillHoleRepository>(services, new FakeDrillHoleRepository(Calls));
                Replace<IGeneralInfoRepository>(services, new FakeGeneralInfoRepository(Calls));
                Replace<ILithologyLayerRepository>(services, new FakeLithologyLayerRepository(Calls));
                Replace<ITubingInstructionRepository>(services, new FakeTubingInstructionRepository(Calls));
                Replace<ICompletionInstructionRepository>(services, new FakeCompletionInstructionRepository(Calls));
                Replace<IInputReportRepository>(services, new FakeInputReportRepository(Calls));
                Replace<ILogCompletionRepository>(services, new FakeLogCompletionRepository(Calls));
                Replace<ICaliperRepository>(services, new FakeCaliperRepository(Calls));
                Replace<IAirliftRepository>(services, new FakeAirliftRepository(Calls));
                Replace<IReferenceDataRepository>(services, new FakeReferenceDataRepository(Calls));
                Replace<IReferenceTableRepository>(services, new FakeReferenceTableRepository(Calls));
                Replace<IWellcadImportRepository>(services, new FakeWellcadImportRepository(Calls));
            }));
    }

    private static void Replace<T>(IServiceCollection services, T fake) where T : class
    {
        services.RemoveAll<T>();
        services.AddSingleton(fake);
    }

    public HttpClient CreateClient() => _factory.CreateClient();

    public void Dispose()
    {
        _factory.Dispose();
        _inner.Dispose();
    }
}
