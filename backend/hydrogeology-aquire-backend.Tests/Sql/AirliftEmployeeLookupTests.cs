using hydrogeology_aquire_backend.Features.Airlift;
using static hydrogeology_aquire_backend.Tests.Characterization.Fakes.Samples;

namespace hydrogeology_aquire_backend.Tests.Sql;

/// <summary>
/// The Airlift save resolves the supervisor and hydrogeologist ids in one
/// query. These pin the behaviour the two separate lookups had: names taken
/// from the database, the supervisor checked first, nothing queried without ids.
/// </summary>
public class AirliftEmployeeLookupTests
{
    private static int EmployeeQueries(ScriptedDatabase db) =>
        db.Commands.Count(c => c.Text.Contains("HG_REF_Employee"));

    private static async Task<(ScriptedDatabase Db, Exception? Error)> SaveAsync(int? supervisorId, int? hydrogeologistId)
    {
        var db = RepositoryWriteTests.Database();
        var report = AirliftReport();
        report.Reception.SupervisorId = supervisorId;
        report.Reception.HydrogeologistId = hydrogeologistId;
        var error = await Record.ExceptionAsync(() => new AirliftRepository(db).SaveAirliftReportAsync(report));
        return (db, error);
    }

    private static string? Saved(ScriptedDatabase db, string column) =>
        db.Commands.Single(c => c.Text.Contains("MERGE dbo.HG_AirliftReport"))
            .Parameters.Single(p => p.Name.TrimStart('@') == column).Value as string;

    [Fact]
    public async Task Names_come_from_the_database()
    {
        var (db, error) = await SaveAsync(12, 11);
        Assert.Null(error);
        Assert.Equal("Sara Lee", Saved(db, "ReceptionSupervisor"));
        Assert.Equal("Bat Erdene", Saved(db, "ReceptionHydrogeologist"));
        Assert.Equal(1, EmployeeQueries(db));
    }

    [Fact]
    public async Task The_same_person_in_both_roles_is_one_lookup()
    {
        var (db, error) = await SaveAsync(11, 11);
        Assert.Null(error);
        Assert.Equal("Bat Erdene", Saved(db, "ReceptionSupervisor"));
        Assert.Equal("Bat Erdene", Saved(db, "ReceptionHydrogeologist"));
        Assert.Equal(1, EmployeeQueries(db));
    }

    [Fact]
    public async Task No_ids_means_no_lookup_and_the_typed_names_are_kept()
    {
        var (db, error) = await SaveAsync(null, null);
        Assert.Null(error);
        Assert.Equal(0, EmployeeQueries(db));
        Assert.Equal("Sara Lee", Saved(db, "ReceptionSupervisor"));
        Assert.Equal("Bat Erdene", Saved(db, "ReceptionHydrogeologist"));
    }

    [Theory]
    [InlineData(99, 98, "Unknown Employee ID: 99")]
    [InlineData(12, 98, "Unknown Employee ID: 98")]
    [InlineData(null, 97, "Unknown Employee ID: 97")]
    public async Task An_unknown_id_is_rejected_supervisor_first(int? supervisorId, int? hydrogeologistId, string message)
    {
        var (db, error) = await SaveAsync(supervisorId, hydrogeologistId);
        Assert.Equal(message, Assert.IsType<ArgumentException>(error).Message);
        Assert.DoesNotContain(db.Commands, c => c.Text.Contains("MERGE"));
    }
}
