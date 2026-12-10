using Microsoft.AspNetCore.Mvc;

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

    private readonly IWellcadImportRepository _repository;

    public WellcadImportController(IWellcadImportRepository repository)
    {
        _repository = repository;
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

    // Match only the one trailing underscore tolerance approved for WellCAD.
    // Preserve the real HydroWorkspace DrillHoleId in all database operations.
    private static string MatchKey(string id)
    {
        var cleaned = id.Trim().ToUpperInvariant();
        return cleaned.EndsWith('_') ? cleaned[..^1] : cleaned;
    }

    private static SavedWellcadFieldsResponse ToResponse(SavedWellcadRow row, bool updated = false)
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

    /// <summary>Returns previously saved WellCAD measurements, even without an Input Report.</summary>
    [HttpGet("{drillHoleId}")]
    public async Task<IActionResult> GetSavedWellcadFields(string drillHoleId, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(drillHoleId)) return BadRequest("DrillHoleId is required.");
        var row = await _repository.GetAsync(drillHoleId, cancellationToken);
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

        var columns = request.Fields
            .Select(field => new KeyValuePair<string, decimal>(Allowed[field.Key], field.Value))
            .ToList();

        var result = await _repository.SaveAsync(
            request.DrillHoleId,
            request.SourceWellId.Trim(),
            request.SourceFileName ?? string.Empty,
            columns,
            cancellationToken);

        return result.Status switch
        {
            WellcadSaveStatus.HoleNotFound =>
                NotFound("Drillhole is not present in the HydroWorkspace project list."),
            WellcadSaveStatus.HoleInSeveralProjects =>
                Conflict("Drillhole ID belongs to multiple projects; automatic import is blocked."),
            _ => Ok(ToResponse(result.Row!, result.InputReportUpdated)),
        };
    }
}
