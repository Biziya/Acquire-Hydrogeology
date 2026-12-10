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
    public async Task Many_rows_split_across_statements_keep_every_row_in_order()
    {
        var db = Database();
        var rods = Enumerable.Range(0, 2345).Select(i => new LogCompletionRod { Id = $"R{i}", Length = i }).ToList();
        var log = LogCompletion();
        log.Rods = rods;
        await new LogCompletionRepository(db).SaveLogCompletionAsync(log);

        var written = InsertedRows.ByTable(db.Commands)["dbo.HG_LogCompletionRod"]!.AsArray();
        Assert.Equal(rods.Select(r => r.Id), written.Select(row => row!["Id"]!["value"]!.GetValue<string>()));
        Assert.Equal(Enumerable.Range(1, rods.Count), written.Select(row => row!["Sequence"]!["value"]!.GetValue<int>()));

        var rodInserts = db.Commands.Where(c => c.Text.Contains("INSERT INTO dbo.HG_LogCompletionRod")).ToList();
        Assert.Equal(5, rodInserts.Count);   // 4 parameters a row: 4 x 500 rows + 345
        Assert.All(rodInserts, c => Assert.True(c.Parameters.Count <= 2100));
        Assert.All(rodInserts, c => Assert.True(c.InTransaction));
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

    /// <summary>
    /// Caliper readings now go through SqlBulkCopy, which needs a real
    /// SqlConnection. So the table handed to it is compared with
    /// Sql.Caliper.Save.json, recorded from the old one-INSERT-per-reading
    /// code, with each decimal rounded to DECIMAL(9,3) the way SQL Server
    /// converted those INSERT parameters.
    /// </summary>
    [Fact]
    public void Caliper_bulk_rows_match_what_the_per_row_inserts_stored()
    {
        var log = CaliperLog();
        log.Readings.Add(new() { Id = "CR-3", Depth = 1.0m, Caliper = 999m });  // duplicate depth: dropped
        log.Readings.Add(new() { Id = "CR-4", Depth = 1.2345m, Caliper = 310.0006m, ImportedCaliper = null });

        var table = CaliperReadingBulkCopy.ToDataTable(log.Readings, log.Id);

        var snapshot = JsonNode.Parse(File.ReadAllText(Path.Combine(
            AppContext.BaseDirectory, "Characterization", "Snapshots", "Sql.Caliper.Save.json")))!;
        var expected = snapshot["rows"]!["dbo.HG_CaliperReading"]!.AsArray();

        Assert.Equal(expected.Count, table.Rows.Count);
        for (var i = 0; i < expected.Count; i++)
        {
            foreach (var (column, cell) in expected[i]!.AsObject())
            {
                var value = cell!["value"];
                object? stored = cell["dbType"]!.GetValue<string>() switch
                {
                    _ when value is null => null,
                    "Decimal" => Math.Round(value.GetValue<decimal>(), 3, MidpointRounding.AwayFromZero),
                    "Boolean" => value.GetValue<bool>(),
                    _ => value.GetValue<string>(),
                };
                var actual = table.Rows[i][column];
                Assert.Equal(stored, actual is DBNull ? null : actual);
            }
        }
        Assert.Equal(310.001m, table.Rows[2]["Caliper"]);
        Assert.Equal(1.235m, table.Rows[2]["Depth"]);
    }
}
