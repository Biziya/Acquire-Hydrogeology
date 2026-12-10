using Dapper;
using Microsoft.AspNetCore.Mvc;
using hydrogeology_aquire_backend.Infrastructure.Data;

namespace hydrogeology_aquire_backend.Features.WellcadImport;

/// <summary>
/// Saves selected WellCAD readings independently of Input Report creation.
/// If an Input Report already exists, the same selected readings are applied
/// without replacing its Development or Additional Work rows.
/// </summary>
[ApiController]
[Route("api/[controller]/[action]")]
public sealed class WellcadImportController : ControllerBase
{
    private static readonly IReadOnlyDictionary<string, string> Allowed =
        new Dictionary<string, string>(StringComparer.Ordinal)
        {
            ["topScreenRealisedM"] = "TopScreenRealisedM",
            ["bottomScreenRealisedM"] = "BottomScreenRealisedM",
            ["finalDepthM"] = "FinalDepthM",
            ["cementPlugTopM"] = "CementPlugTopM",
            ["clayPlugTopM"] = "ClayPlugTopM",
            ["gravelTopM"] = "GravelTopM",
        };

    private readonly ISqlConnectionFactory _connectionFactory;

    public WellcadImportController(ISqlConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public sealed class SaveWellcadFieldsRequest
    {
        public string DrillHoleId { get; set; } = string.Empty;
        public string SourceWellId { get; set; } = string.Empty;
        public string SourceFileName { get; set; } = string.Empty;
        public Dictionary<string, decimal> Fields { get; set; } = new();
    }

    public sealed class SavedWellcadFieldsResponse
    {
        public string DrillHoleId { get; set; } = string.Empty;
        public string SourceWellId { get; set; } = string.Empty;
        public string SourceFileName { get; set; } = string.Empty;
        public DateTime ImportedAtUtc { get; set; }
        public Dictionary<string, decimal> Fields { get; set; } = new();
        public bool InputReportUpdated { get; set; }
    }

    private sealed class SavedRow
    {
        public string DrillHoleId { get; set; } = string.Empty;
        public string SourceWellId { get; set; } = string.Empty;
        public string SourceFileName { get; set; } = string.Empty;
        public DateTime ImportedAtUtc { get; set; }
        public decimal? TopScreenRealisedM { get; set; }
        public decimal? BottomScreenRealisedM { get; set; }
        public decimal? FinalDepthM { get; set; }
        public decimal? CementPlugTopM { get; set; }
        public decimal? ClayPlugTopM { get; set; }
        public decimal? GravelTopM { get; set; }
    }

    // Match only the one trailing underscore tolerance approved for WellCAD.
    // Preserve the real HydroWorkspace DrillHoleId in all database operations.
    private static string MatchKey(string id)
    {
        var cleaned = id.Trim().ToUpperInvariant();
        return cleaned.EndsWith('_') ? cleaned[..^1] : cleaned;
    }

    private static SavedWellcadFieldsResponse ToResponse(SavedRow row, bool updated = false)
    {
        var fields = new Dictionary<string, decimal>();
        if (row.TopScreenRealisedM.HasValue) fields["topScreenRealisedM"] = row.TopScreenRealisedM.Value;
        if (row.BottomScreenRealisedM.HasValue) fields["bottomScreenRealisedM"] = row.BottomScreenRealisedM.Value;
        if (row.FinalDepthM.HasValue) fields["finalDepthM"] = row.FinalDepthM.Value;
        if (row.CementPlugTopM.HasValue) fields["cementPlugTopM"] = row.CementPlugTopM.Value;
        if (row.ClayPlugTopM.HasValue) fields["clayPlugTopM"] = row.ClayPlugTopM.Value;
        if (row.GravelTopM.HasValue) fields["gravelTopM"] = row.GravelTopM.Value;
        return new SavedWellcadFieldsResponse
        {
            DrillHoleId = row.DrillHoleId,
            SourceWellId = row.SourceWellId,
            SourceFileName = row.SourceFileName,
            ImportedAtUtc = row.ImportedAtUtc,
            Fields = fields,
            InputReportUpdated = updated,
        };
    }

    private const string ReadSql = @"
SELECT DrillHoleId, SourceWellId, SourceFileName, ImportedAtUtc,
       TopScreenRealisedM, BottomScreenRealisedM, FinalDepthM,
       CementPlugTopM, ClayPlugTopM, GravelTopM
FROM dbo.HG_WellcadImport WHERE DrillHoleId = @DrillHoleId;";

    /// <summary>Returns previously saved WellCAD measurements, even without an Input Report.</summary>
    [HttpGet("{drillHoleId}")]
    public async Task<IActionResult> GetSavedWellcadFields(string drillHoleId, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(drillHoleId)) return BadRequest("DrillHoleId is required.");
        using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
        var row = await connection.QuerySingleOrDefaultAsync<SavedRow>(
            new CommandDefinition(ReadSql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));
        return row is null ? NotFound() : Ok(ToResponse(row));
    }

    /// <summary>Save reviewed depths first; updating an existing Input Report is optional, not required.</summary>
    [HttpPost]
    public async Task<IActionResult> SaveSelectedFields(
        [FromBody] SaveWellcadFieldsRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.DrillHoleId) ||
            string.IsNullOrWhiteSpace(request.SourceWellId))
            return BadRequest("DrillHoleId and SourceWellId are required.");
        if (request.DrillHoleId.Length > 64 || request.SourceWellId.Length > 64 ||
            (request.SourceFileName?.Length ?? 0) > 255)
            return BadRequest("WellCAD IDs or file name are too long.");
        if (MatchKey(request.DrillHoleId) != MatchKey(request.SourceWellId))
            return BadRequest("WellCAD WELL ID does not match the HydroWorkspace Drillhole ID.");
        if (request.Fields is null || request.Fields.Count == 0 || request.Fields.Count > Allowed.Count)
            return BadRequest("Select between 1 and 6 fields to import.");
        foreach (var (field, value) in request.Fields)
        {
            if (!Allowed.ContainsKey(field)) return BadRequest($"Unsupported field: {field}");
            if (value < 0 || value > 999999.999m) return BadRequest($"Depth outside allowed range: {field}");
        }
        if (request.Fields.TryGetValue("topScreenRealisedM", out var top) &&
            request.Fields.TryGetValue("bottomScreenRealisedM", out var bottom) && top >= bottom)
            return BadRequest("Screen top must be shallower than screen bottom.");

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
            projectCountSql, new { request.DrillHoleId }, cancellationToken: cancellationToken));
        if (matchingProjects == 0) return NotFound("Drillhole is not present in the HydroWorkspace project list.");
        if (matchingProjects > 1) return Conflict("Drillhole ID belongs to multiple projects; automatic import is blocked.");

        var parameters = new DynamicParameters();
        parameters.Add("DrillHoleId", request.DrillHoleId);
        parameters.Add("SourceWellId", request.SourceWellId.Trim());
        parameters.Add("SourceFileName", request.SourceFileName ?? string.Empty);
        var columns = new List<string>();
        var assignments = new List<string>();
        var placeholders = new List<string>();
        var index = 0;
        foreach (var (field, value) in request.Fields)
        {
            // Column identifiers are exclusively from the fixed whitelist.
            var column = $"[{Allowed[field]}]";
            var parameter = $"Value{index++}";
            columns.Add(column);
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
([DrillHoleId], [SourceWellId], [SourceFileName], {string.Join(", ", columns)})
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

            var row = await connection.QuerySingleAsync<SavedRow>(new CommandDefinition(
                ReadSql, new { request.DrillHoleId }, cancellationToken: cancellationToken));
            return Ok(ToResponse(row, reportUpdated));
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }
}
