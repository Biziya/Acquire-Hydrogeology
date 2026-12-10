using hydrogeology_aquire_backend.Features.Airlift;
using hydrogeology_aquire_backend.Features.Caliper;
using hydrogeology_aquire_backend.Features.CompletionInstruction;
using hydrogeology_aquire_backend.Features.InputReport;
using hydrogeology_aquire_backend.Features.LithologyLayer;
using hydrogeology_aquire_backend.Features.LogCompletion;
using hydrogeology_aquire_backend.Features.ReferenceTables;
using hydrogeology_aquire_backend.Features.Shared;
using hydrogeology_aquire_backend.Features.TubingInstruction;
using hydrogeology_aquire_backend.Infrastructure.Data;
using static hydrogeology_aquire_backend.Tests.Characterization.Fakes.Samples;
using static hydrogeology_aquire_backend.Tests.Sql.ScriptedDatabase;

namespace hydrogeology_aquire_backend.Tests.Sql;

/// <summary>
/// Database round trips (commands sent) and connections opened per
/// repository operation, with <see cref="N"/> child rows. These are the
/// before/after measurements in docs/refactor/backend-notes.md.
/// </summary>
public class RoundTripTests
{
    private const int N = 500;

    private static ScriptedDatabase Database() => RepositoryWriteTests.Database();

    private static void AssertTrips(ScriptedDatabase db, int commands, int connections)
    {
        Assert.Equal(commands, db.Commands.Count);
        Assert.Equal(connections, db.ConnectionsOpened);
    }

    [Fact]
    public async Task Caliper_save()
    {
        var db = Database();
        var log = CaliperLog();
        log.Readings = Enumerable.Range(0, N).Select(i => new CaliperReading { Id = $"R{i}", Depth = i / 10m, Caliper = 300m }).ToList();

        // The readings now go through SqlBulkCopy, which needs a real
        // SqlConnection, so the scripted save stops there. Recorded: the
        // MERGE, the id lookup and the delete. On SQL Server the bulk load
        // adds a fixed couple of round trips (metadata + data, whatever N
        // is) and the re-read one more: about 6 in total, was N + 4.
        await Assert.ThrowsAsync<InvalidCastException>(
            () => new CaliperRepository(db).SaveCaliperLogAsync(log));
        AssertTrips(db, commands: 3, connections: 1);
    }

    [Fact]
    public async Task Airlift_save()
    {
        var db = Database();
        var report = AirliftReport();
        report.Steps = Enumerable.Range(0, N).Select(i => new AirliftStep { Id = $"S{i}", Sequence = i + 1, Kind = "start" }).ToList();
        await new AirliftRepository(db).SaveAirliftReportAsync(report);
        AssertTrips(db, commands: N + 6, connections: 2);
    }

    [Fact]
    public async Task Airlift_latest_session_for_a_hole()
    {
        var db = Database();
        db.Results.Insert(0, ("ORDER BY HeaderDate DESC", _ => new[]
        {
            Table("Id, DrillHoleId, HeaderDate, CreatedDate, ModifiedDate",
                new object?[] { AirliftReportId, HoleId, "2024-04-05", Created, null }),
        }));
        await new AirliftRepository(db).GetAirliftReportByDrillHoleIdAsync(HoleId);
        AssertTrips(db, commands: 2, connections: 2);
    }

    [Fact]
    public async Task TubingInstruction_save()
    {
        var db = Database();
        var tubing = TubingInstruction();
        tubing.Intervals = Enumerable.Range(0, N).Select(i => TubingInterval($"T{i}", i + 1, false)).ToList();
        await new TubingInstructionRepository(db).SaveTubingInstructionAsync(tubing);
        AssertTrips(db, commands: N + 3, connections: 2);
    }

    [Fact]
    public async Task LithologyLayer_replace()
    {
        var db = Database();
        var layers = Enumerable.Range(0, N).Select(i => new LithologyLayer { Id = $"L{i}", FromDepth = i, ToDepth = i + 1 }).ToList();
        await new LithologyLayerRepository(db).ReplaceLithologyLayersAsync(HoleId, layers);
        AssertTrips(db, commands: N + 2, connections: 2);
    }

    [Fact]
    public async Task InputReport_save()
    {
        var db = Database();
        var report = InputReport();
        report.Developments = Enumerable.Range(0, N).Select(i => new InputReportDevelopment { Id = $"D{i}" }).ToList();
        report.AdditionalWork = Enumerable.Range(0, N).Select(i => new InputReportAdditionalWork { Id = $"W{i}" }).ToList();
        await new InputReportRepository(db).SaveInputReportAsync(report);
        AssertTrips(db, commands: 2 * N + 5, connections: 2);
    }

    [Fact]
    public async Task LogCompletion_save()
    {
        var db = Database();
        var log = LogCompletion();
        log.Rods = Enumerable.Range(0, N).Select(i => new LogCompletionRod { Id = $"R{i}", Length = 3m }).ToList();
        log.Entries = Enumerable.Range(0, N).Select(i => new LogCompletionEntry { Id = $"E{i}", PhaseId = "PHASE_CLAY", Bags = 1m }).ToList();
        await new LogCompletionRepository(db).SaveLogCompletionAsync(log);
        AssertTrips(db, commands: 2 * N + 6, connections: 2);
    }

    [Fact]
    public async Task CompletionInstruction_save()
    {
        var db = Database();
        var instruction = CompletionInstruction();
        instruction.FillingMaterials = Enumerable.Range(0, N).Select(i => new FillingMaterial { Id = $"F{i}", MaterialType = "gravel" }).ToList();
        await new CompletionInstructionRepository(db).SaveCompletionInstructionAsync(instruction);
        AssertTrips(db, commands: N + 4, connections: 2);
    }

    [Fact]
    public async Task Reference_table_schema_read_twice()
    {
        var db = Database();
        var repository = new ReferenceTableRepository(db, new DatabaseSchemaReader(db));
        await repository.GetSchemaAsync();
        await repository.GetSchemaAsync();
        AssertTrips(db, commands: 2, connections: 2);
    }
}
