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
        // 16 parameters a row -> 125 rows per INSERT -> 4 statements (was N);
        // one employee query for supervisor and hydrogeologist (was two).
        AssertTrips(db, commands: 5 + 4, connections: 2);
    }

    [Fact]
    public async Task Airlift_latest_session_for_a_hole()
    {
        var db = Database();
        db.Results.Insert(0, ("SELECT Id, DrillHoleId, HeaderDate, CreatedDate, ModifiedDate", _ => new[]
        {
            Table("Id, DrillHoleId, HeaderDate, CreatedDate, ModifiedDate",
                new object?[] { AirliftReportId, HoleId, "2024-04-05", Created, null }),
        }));
        await new AirliftRepository(db).GetAirliftReportByDrillHoleIdAsync(HoleId);
        // One batch on one connection (was the list query, then GetById on a
        // second connection).
        AssertTrips(db, commands: 1, connections: 1);
        Assert.Equal(new[] { "@DrillHoleId" }, db.Commands[0].Parameters.Select(p => "@" + p.Name.TrimStart('@')));
    }

    [Fact]
    public async Task TubingInstruction_save()
    {
        var db = Database();
        var tubing = TubingInstruction();
        tubing.Intervals = Enumerable.Range(0, N).Select(i => TubingInterval($"T{i}", i + 1, false)).ToList();
        await new TubingInstructionRepository(db).SaveTubingInstructionAsync(tubing);
        // 9 parameters a row -> 222 rows per INSERT -> 3 statements (was N).
        AssertTrips(db, commands: 3 + 3, connections: 2);
    }

    [Fact]
    public async Task LithologyLayer_replace()
    {
        var db = Database();
        var layers = Enumerable.Range(0, N).Select(i => new LithologyLayer { Id = $"L{i}", FromDepth = i, ToDepth = i + 1 }).ToList();
        await new LithologyLayerRepository(db).ReplaceLithologyLayersAsync(HoleId, layers);
        // 6 parameters a row -> 333 rows per INSERT -> 2 statements (was N).
        AssertTrips(db, commands: 2 + 2, connections: 2);
    }

    [Fact]
    public async Task InputReport_save()
    {
        var db = Database();
        var report = InputReport();
        report.Developments = Enumerable.Range(0, N).Select(i => new InputReportDevelopment { Id = $"D{i}" }).ToList();
        report.AdditionalWork = Enumerable.Range(0, N).Select(i => new InputReportAdditionalWork { Id = $"W{i}" }).ToList();
        await new InputReportRepository(db).SaveInputReportAsync(report);
        // Developments: 15 parameters -> 133 rows per INSERT -> 4; work: 7 -> 285 -> 2 (was 2N).
        AssertTrips(db, commands: 5 + 4 + 2, connections: 2);
    }

    [Fact]
    public async Task LogCompletion_save()
    {
        var db = Database();
        var log = LogCompletion();
        log.Rods = Enumerable.Range(0, N).Select(i => new LogCompletionRod { Id = $"R{i}", Length = 3m }).ToList();
        log.Entries = Enumerable.Range(0, N).Select(i => new LogCompletionEntry { Id = $"E{i}", PhaseId = "PHASE_CLAY", Bags = 1m }).ToList();
        await new LogCompletionRepository(db).SaveLogCompletionAsync(log);
        // Rods: 4 parameters -> 500 rows per INSERT -> 1; entries: 10 -> 200 -> 3 (was 2N).
        AssertTrips(db, commands: 6 + 1 + 3, connections: 2);
    }

    [Fact]
    public async Task CompletionInstruction_save()
    {
        var db = Database();
        var instruction = CompletionInstruction();
        instruction.FillingMaterials = Enumerable.Range(0, N).Select(i => new FillingMaterial { Id = $"F{i}", MaterialType = "gravel" }).ToList();
        await new CompletionInstructionRepository(db).SaveCompletionInstructionAsync(instruction);
        // 7 parameters a row -> 285 rows per INSERT -> 2 statements (was N).
        AssertTrips(db, commands: 4 + 2, connections: 2);
    }

    [Fact]
    public async Task Reference_table_schema_read_twice()
    {
        var db = Database();
        var repository = new ReferenceTableRepository(db, new DatabaseSchemaReader(db));
        await repository.GetSchemaAsync();
        await repository.GetSchemaAsync();
        // Cached for the life of the process (was one read per call).
        AssertTrips(db, commands: 1, connections: 1);
    }

    [Fact]
    public async Task A_failed_schema_read_is_not_cached()
    {
        var db = Database();
        var reader = new DatabaseSchemaReader(new FailingOnce(db));
        await Assert.ThrowsAsync<InvalidOperationException>(() => reader.ReadDboColumnsAsync());
        await reader.ReadDboColumnsAsync();
        await reader.ReadDboColumnsAsync();
        AssertTrips(db, commands: 1, connections: 1);
    }

    private sealed class FailingOnce(ISqlConnectionFactory inner) : ISqlConnectionFactory
    {
        private bool _failed;

        public Task<System.Data.IDbConnection> CreateOpenConnectionAsync(CancellationToken cancellationToken = default)
        {
            if (_failed) return inner.CreateOpenConnectionAsync(cancellationToken);
            _failed = true;
            throw new InvalidOperationException("database is down (test)");
        }
    }
}
