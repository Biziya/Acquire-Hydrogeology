using System.Text.Json.Nodes;
using hydrogeology_aquire_backend.Features.Airlift;
using hydrogeology_aquire_backend.Features.Caliper;
using hydrogeology_aquire_backend.Features.CompletionInstruction;
using hydrogeology_aquire_backend.Features.InputReport;
using hydrogeology_aquire_backend.Features.LithologyLayer;
using hydrogeology_aquire_backend.Features.LogCompletion;
using hydrogeology_aquire_backend.Features.TubingInstruction;
using hydrogeology_aquire_backend.Tests.Characterization;
using static hydrogeology_aquire_backend.Tests.Characterization.Fakes.Samples;
using static hydrogeology_aquire_backend.Tests.Sql.ScriptedDatabase;

namespace hydrogeology_aquire_backend.Tests.Sql;

/// <summary>
/// Runs the real repositories' saves against <see cref="ScriptedDatabase"/>
/// and snapshots the child rows they insert (values, order and parameter
/// types). Batching the inserts must leave these snapshots unchanged.
/// </summary>
public class RepositoryWriteTests
{
    internal static ScriptedDatabase Database()
    {
        var db = new ScriptedDatabase();
        db.Results.Add(("HG_REF_Employee", p => new[] { Employees(p) }));
        db.Results.Add(("FROM dbo.HG_CompletionPhase p", _ => new[]
        {
            Table("PhaseId, Rate", new object?[] { "PHASE_GRAVEL", 25m }, new object?[] { "PHASE_CLAY", 20m }),
        }));
        return db;
    }

    /// <summary>Employees 11 and 12, whichever the query asks for (by @Id or an IN list).</summary>
    private static System.Data.DataTable Employees(IReadOnlyDictionary<string, object?> parameters)
    {
        var known = new Dictionary<int, (string First, string Last)> { [11] = ("Bat", "Erdene"), [12] = ("Sara", "Lee") };
        var wanted = parameters.Values.OfType<int>().Distinct().Where(known.ContainsKey).ToList();
        return Table("Id, FirstName, LastName",
            wanted.Select(id => new object?[] { id, known[id].First, known[id].Last }).ToArray());
    }

    private static void Verify(string name, ScriptedDatabase db) =>
        Snapshot.Verify("Sql." + name, new JsonObject { ["rows"] = InsertedRows.ByTable(db.Commands) });

    [Fact]
    public async Task Airlift_save_writes_its_steps()
    {
        var db = Database();
        var report = AirliftReport();
        report.Steps.Add(new AirliftStep { Id = "", Sequence = 0, Kind = "", Label = null!, FromTime = null! });
        await new AirliftRepository(db).SaveAirliftReportAsync(report);
        Verify("Airlift.Save", db);
    }

    [Fact]
    public async Task TubingInstruction_save_writes_its_intervals()
    {
        var db = Database();
        var tubing = TubingInstruction();
        tubing.Intervals!.Add(TubingInterval("TV-3", null, null));
        await new TubingInstructionRepository(db).SaveTubingInstructionAsync(tubing);
        Verify("TubingInstruction.Save", db);
    }

    [Fact]
    public async Task LithologyLayer_replace_writes_its_layers()
    {
        var db = Database();
        await new LithologyLayerRepository(db).ReplaceLithologyLayersAsync(HoleId, LithologyLayers());
        Verify("LithologyLayer.Replace", db);
    }

    [Fact]
    public async Task InputReport_save_writes_developments_and_additional_work()
    {
        var db = Database();
        var report = InputReport();
        report.Developments.Add(new InputReportDevelopment { Id = "IRD-2", DevelopmentType = null!, WaterQuality = null! });
        report.AdditionalWork.Add(new InputReportAdditionalWork { Id = "IRW-2", Task = null! });
        await new InputReportRepository(db).SaveInputReportAsync(report);
        Verify("InputReport.Save", db);
    }

    [Fact]
    public async Task LogCompletion_save_writes_rods_and_entries()
    {
        var db = Database();
        await new LogCompletionRepository(db).SaveLogCompletionAsync(LogCompletion());
        Verify("LogCompletion.Save", db);
    }

    [Fact]
    public async Task CompletionInstruction_save_writes_its_filling_materials()
    {
        var db = Database();
        await new CompletionInstructionRepository(db).SaveCompletionInstructionAsync(CompletionInstruction());
        Verify("CompletionInstruction.Save", db);
    }

    [Fact]
    public async Task Caliper_save_writes_its_readings()
    {
        var db = Database();
        var log = CaliperLog();
        log.Readings.Add(new() { Id = "CR-3", Depth = 1.0m, Caliper = 999m });  // duplicate depth: dropped
        log.Readings.Add(new() { Id = "CR-4", Depth = 1.2345m, Caliper = 310.0006m, ImportedCaliper = null });
        await new CaliperRepository(db).SaveCaliperLogAsync(log);
        Verify("Caliper.Save", db);
    }
}
