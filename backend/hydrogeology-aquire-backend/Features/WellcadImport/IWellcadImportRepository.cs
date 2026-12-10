namespace hydrogeology_aquire_backend.Features.WellcadImport;

/// <summary>Saved WellCAD readings for a hole (dbo.HG_WellcadImport).</summary>
public interface IWellcadImportRepository
{
    /// <summary>The saved row for the hole, or null when none was imported.</summary>
    Task<SavedWellcadRow?> GetAsync(string drillHoleId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Checks the hole belongs to exactly one project, then inserts or
    /// updates its WellCAD row and applies the same values to an existing
    /// Input Report, in one transaction.
    /// </summary>
    /// <param name="columns">
    /// Column name and value pairs, in request order. Column names must come
    /// from the controller's whitelist: they are interpolated into the SQL.
    /// </param>
    Task<WellcadSaveResult> SaveAsync(
        string drillHoleId,
        string sourceWellId,
        string sourceFileName,
        IReadOnlyList<KeyValuePair<string, decimal>> columns,
        CancellationToken cancellationToken = default);
}

public enum WellcadSaveStatus
{
    Saved,
    HoleNotFound,
    HoleInSeveralProjects,
}

/// <param name="Row">The saved row; set only when <paramref name="Status"/> is Saved.</param>
public sealed record WellcadSaveResult(WellcadSaveStatus Status, SavedWellcadRow? Row, bool InputReportUpdated);

public sealed class SavedWellcadRow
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
