using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;

namespace hydrogeology_aquire_backend.Features.WellcadImport;

public sealed class WellcadImportRepository : IWellcadImportRepository
{
    private const string ReadSql = @"
SELECT DrillHoleId, SourceWellId, SourceFileName, ImportedAtUtc,
       TopScreenRealisedM, BottomScreenRealisedM, FinalDepthM,
       CementPlugTopM, ClayPlugTopM, GravelTopM
FROM dbo.HG_WellcadImport WHERE DrillHoleId = @DrillHoleId;";

    private readonly ISqlConnectionFactory _connectionFactory;

    public WellcadImportRepository(ISqlConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<SavedWellcadRow?> GetAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
        return await connection.QuerySingleOrDefaultAsync<SavedWellcadRow>(
            new CommandDefinition(ReadSql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));
    }

    public async Task<WellcadSaveResult> SaveAsync(
        string drillHoleId,
        string sourceWellId,
        string sourceFileName,
        IReadOnlyList<KeyValuePair<string, decimal>> columns,
        CancellationToken cancellationToken = default)
    {
        using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
        // Drillhole IDs are read from the acQuire collar view, not invented from the WCL.
        // Require one project for the ID, so a duplicate cannot be targeted accidentally.
        const string projectCountSql = @"
SELECT COUNT(*) FROM (
    SELECT DISTINCT CAST([Project] AS NVARCHAR(64)) AS ProjectId
    FROM ACQMN01.dbo.DataExplorer_Collar
    WHERE CAST([HoleID] AS NVARCHAR(64)) = @DrillHoleId
) AS Matches;";
        var matchingProjects = await connection.ExecuteScalarAsync<int>(new CommandDefinition(
            projectCountSql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));
        if (matchingProjects == 0) return new WellcadSaveResult(WellcadSaveStatus.HoleNotFound, null, false);
        if (matchingProjects > 1) return new WellcadSaveResult(WellcadSaveStatus.HoleInSeveralProjects, null, false);

        var parameters = new DynamicParameters();
        parameters.Add("DrillHoleId", drillHoleId);
        parameters.Add("SourceWellId", sourceWellId);
        parameters.Add("SourceFileName", sourceFileName);
        var columnNames = new List<string>();
        var assignments = new List<string>();
        var placeholders = new List<string>();
        var index = 0;
        foreach (var (name, value) in columns)
        {
            // Column identifiers are exclusively from the fixed whitelist.
            var column = $"[{name}]";
            var parameter = $"Value{index++}";
            columnNames.Add(column);
            assignments.Add($"{column} = @{parameter}");
            placeholders.Add($"@{parameter}");
            parameters.Add(parameter, value);
        }

        using var transaction = connection.BeginTransaction();
        try
        {
            // Do not replace unselected measurements on repeat imports.
            const string existsSql = @"SELECT COUNT(1) FROM dbo.HG_WellcadImport WITH (UPDLOCK, HOLDLOCK)
WHERE DrillHoleId = @DrillHoleId;";
            var exists = await connection.ExecuteScalarAsync<int>(new CommandDefinition(
                existsSql, parameters, transaction, cancellationToken: cancellationToken)) > 0;
            if (exists)
            {
                var sql = $@"UPDATE dbo.HG_WellcadImport SET
{string.Join(", ", assignments)}, SourceWellId = @SourceWellId,
SourceFileName = @SourceFileName, ImportedAtUtc = SYSUTCDATETIME()
WHERE DrillHoleId = @DrillHoleId;";
                await connection.ExecuteAsync(new CommandDefinition(sql, parameters, transaction,
                    cancellationToken: cancellationToken));
            }
            else
            {
                var sql = $@"INSERT INTO dbo.HG_WellcadImport
([DrillHoleId], [SourceWellId], [SourceFileName], {string.Join(", ", columnNames)})
VALUES (@DrillHoleId, @SourceWellId, @SourceFileName, {string.Join(", ", placeholders)});";
                await connection.ExecuteAsync(new CommandDefinition(sql, parameters, transaction,
                    cancellationToken: cancellationToken));
            }

            // Preserve previous behavior when an Input Report already exists.
            // No report is created if none exists, and child rows remain untouched.
            var reportSql = $@"UPDATE dbo.HG_InputReport SET
{string.Join(", ", assignments)}, [ModifiedDate] = SYSUTCDATETIME()
WHERE DrillHoleId = @DrillHoleId;";
            var reportUpdated = await connection.ExecuteAsync(new CommandDefinition(
                reportSql, parameters, transaction, cancellationToken: cancellationToken)) > 0;
            transaction.Commit();

            var row = await connection.QuerySingleAsync<SavedWellcadRow>(new CommandDefinition(
                ReadSql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));
            return new WellcadSaveResult(WellcadSaveStatus.Saved, row, reportUpdated);
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }
}
