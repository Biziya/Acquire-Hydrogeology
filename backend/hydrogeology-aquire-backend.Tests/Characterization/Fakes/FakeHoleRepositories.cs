using hydrogeology_aquire_backend.Features.Caliper;
using hydrogeology_aquire_backend.Features.CompletionInstruction;
using hydrogeology_aquire_backend.Features.DrillHole;
using hydrogeology_aquire_backend.Features.GeneralInfo;
using hydrogeology_aquire_backend.Features.InputReport;
using hydrogeology_aquire_backend.Features.LithologyLayer;
using hydrogeology_aquire_backend.Features.LogCompletion;
using hydrogeology_aquire_backend.Features.Project;
using hydrogeology_aquire_backend.Features.Shared;
using hydrogeology_aquire_backend.Features.TubingInstruction;


namespace hydrogeology_aquire_backend.Tests.Characterization.Fakes;

/// <summary>
/// Fakes for the per-hole sheets. A known hole id gets the fixed sample; any
/// other id gets null, which exercises the controllers' 404 paths.
/// </summary>
internal abstract class FakeRepository(CallLog log, string name)
{
    protected void Record(string method, params object?[] args) => log.Add(name, method, args);

    protected static bool Known(string holeId) =>
        holeId == Samples.HoleId || holeId == Samples.OtherHoleId;
}

internal sealed class FakeProjectRepository(CallLog log) : FakeRepository(log, "Project"), IProjectRepository
{
    public Task<List<Project>> GetProjectsAsync(CancellationToken cancellationToken = default)
    {
        Record(nameof(GetProjectsAsync));
        return Task.FromResult(new List<Project> { Samples.Project() });
    }

    public Task<Project?> GetProjectByHoleIdAsync(string holeId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetProjectByHoleIdAsync), holeId);
        return Task.FromResult(Known(holeId) ? new Project { ProjectId = Samples.ProjectId } : null);
    }
}

internal sealed class FakeDrillHoleRepository(CallLog log) : FakeRepository(log, "DrillHole"), IDrillHoleRepository
{
    public Task<List<DrillHole>> GetDrillHolesByProjectAsync(string projectId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetDrillHolesByProjectAsync), projectId);
        return Task.FromResult(projectId == Samples.ProjectId ? Samples.Project().DrillHoles : new List<DrillHole>());
    }

    public Task<DrillHole?> GetDrillHoleByIdAsync(string holeId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetDrillHoleByIdAsync), holeId);
        return Task.FromResult(Known(holeId) ? Samples.DrillHole(holeId) : null);
    }
}

internal sealed class FakeGeneralInfoRepository(CallLog log) : FakeRepository(log, "GeneralInfo"), IGeneralInfoRepository
{
    public Task<GeneralInfo?> GetGeneralInfoAsync(string holeId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetGeneralInfoAsync), holeId);
        return Task.FromResult(Known(holeId) ? Samples.GeneralInfo() : null);
    }

    public Task<GeneralInfo> SaveGeneralInfo(GeneralInfo generalInfo, CancellationToken cancellationToken = default)
    {
        Record(nameof(SaveGeneralInfo), generalInfo);
        return Task.FromResult(Samples.GeneralInfo());
    }
}

internal sealed class FakeLithologyLayerRepository(CallLog log) : FakeRepository(log, "LithologyLayer"), ILithologyLayerRepository
{
    public Task<List<LithologyLayer>> GetLithologyLayersByDrillHoleIdAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetLithologyLayersByDrillHoleIdAsync), drillHoleId);
        return Task.FromResult(Known(drillHoleId) ? Samples.LithologyLayers() : new List<LithologyLayer>());
    }

    public Task<List<LithologyLayer>> ReplaceLithologyLayersAsync(
        string drillHoleId, IReadOnlyCollection<LithologyLayer> layers, CancellationToken cancellationToken = default)
    {
        Record(nameof(ReplaceLithologyLayersAsync), drillHoleId, layers);
        return Task.FromResult(Samples.LithologyLayers());
    }
}

internal sealed class FakeTubingInstructionRepository(CallLog log) : FakeRepository(log, "TubingInstruction"), ITubingInstructionRepository
{
    public Task<List<TubingInstruction>> GetTubingInstructionsAsync(CancellationToken cancellationToken = default)
    {
        Record(nameof(GetTubingInstructionsAsync));
        return Task.FromResult(new List<TubingInstruction>
        {
            Samples.TubingInstruction(), Samples.TubingInstruction(Samples.OtherHoleId),
        });
    }

    public Task<TubingInstruction?> GetTubingInstructionByDrillHoleIdAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetTubingInstructionByDrillHoleIdAsync), drillHoleId);
        return Task.FromResult(Known(drillHoleId) ? Samples.TubingInstruction(drillHoleId) : null);
    }

    public Task<TubingInstruction> SaveTubingInstructionAsync(TubingInstruction tubingInstruction, CancellationToken cancellationToken = default)
    {
        Record(nameof(SaveTubingInstructionAsync), tubingInstruction);
        return Task.FromResult(Samples.TubingInstruction());
    }
}

internal sealed class FakeCompletionInstructionRepository(CallLog log) : FakeRepository(log, "CompletionInstruction"), ICompletionInstructionRepository
{
    public Task<CompletionInstruction?> GetCompletionInstructionByDrillholeIdAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetCompletionInstructionByDrillholeIdAsync), drillHoleId);
        return Task.FromResult(Known(drillHoleId) ? Samples.CompletionInstruction() : null);
    }

    public Task<CompletionInstruction> SaveCompletionInstructionAsync(CompletionInstruction completionInstruction, CancellationToken cancellationToken = default)
    {
        Record(nameof(SaveCompletionInstructionAsync), completionInstruction);
        return Task.FromResult(Samples.CompletionInstruction());
    }
}

internal sealed class FakeInputReportRepository(CallLog log) : FakeRepository(log, "InputReport"), IInputReportRepository
{
    public Task<InputReport?> GetInputReportByDrillHoleIdAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetInputReportByDrillHoleIdAsync), drillHoleId);
        return Task.FromResult(Known(drillHoleId) ? Samples.InputReport() : null);
    }

    public Task<InputReport> SaveInputReportAsync(InputReport inputReport, CancellationToken cancellationToken = default)
    {
        Record(nameof(SaveInputReportAsync), inputReport);
        return Task.FromResult(Samples.InputReport());
    }
}

internal sealed class FakeLogCompletionRepository(CallLog log) : FakeRepository(log, "LogCompletion"), ILogCompletionRepository
{
    public Task<LogCompletion?> GetLogCompletionByDrillHoleIdAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetLogCompletionByDrillHoleIdAsync), drillHoleId);
        return Task.FromResult(Known(drillHoleId) ? Samples.LogCompletion() : null);
    }

    public Task<LogCompletion> SaveLogCompletionAsync(LogCompletion logCompletion, CancellationToken cancellationToken = default)
    {
        Record(nameof(SaveLogCompletionAsync), logCompletion);
        return Task.FromResult(Samples.LogCompletion());
    }
}

internal sealed class FakeCaliperRepository(CallLog log) : FakeRepository(log, "Caliper"), ICaliperRepository
{
    public Task<CaliperLog?> GetCaliperLogByDrillHoleIdAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetCaliperLogByDrillHoleIdAsync), drillHoleId);
        return Task.FromResult(Known(drillHoleId) ? Samples.CaliperLog() : null);
    }

    public Task<CaliperLog> SaveCaliperLogAsync(CaliperLog caliperLog, CancellationToken cancellationToken = default)
    {
        Record(nameof(SaveCaliperLogAsync), caliperLog);
        return Task.FromResult(Samples.CaliperLog());
    }

    public Task<bool> DeleteCaliperLogByDrillHoleIdAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(DeleteCaliperLogByDrillHoleIdAsync), drillHoleId);
        return Task.FromResult(Known(drillHoleId));
    }
}
