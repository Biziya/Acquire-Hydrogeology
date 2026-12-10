using hydrogeology_aquire_backend.Features.Airlift;
using hydrogeology_aquire_backend.Features.ReferenceData;
using hydrogeology_aquire_backend.Features.ReferenceTables;
using hydrogeology_aquire_backend.Features.WellcadImport;

namespace hydrogeology_aquire_backend.Tests.Characterization.Fakes;

internal sealed class FakeAirliftRepository(CallLog log) : FakeRepository(log, "Airlift"), IAirliftRepository
{
    public Task<IReadOnlyList<AirliftReportSummary>> ListAirliftReportsByDrillHoleIdAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(ListAirliftReportsByDrillHoleIdAsync), drillHoleId);
        IReadOnlyList<AirliftReportSummary> list = Known(drillHoleId) ? Samples.AirliftSummaries() : new List<AirliftReportSummary>();
        return Task.FromResult(list);
    }

    public Task<AirliftReport?> GetAirliftReportByIdAsync(string reportId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetAirliftReportByIdAsync), reportId);
        return Task.FromResult(reportId == Samples.AirliftReportId ? Samples.AirliftReport() : null);
    }

    public Task<AirliftReport?> GetAirliftReportByDrillHoleIdAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetAirliftReportByDrillHoleIdAsync), drillHoleId);
        return Task.FromResult(Known(drillHoleId) ? Samples.AirliftReport() : null);
    }

    public Task<bool> DeleteAirliftReportAsync(string reportId, string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(DeleteAirliftReportAsync), reportId, drillHoleId);
        return Task.FromResult(reportId == Samples.AirliftReportId && drillHoleId == Samples.HoleId);
    }

    /// <summary>Throws like the real repository does for an unknown airlift type.</summary>
    public Task<AirliftReport> SaveAirliftReportAsync(AirliftReport airliftReport, CancellationToken cancellationToken = default)
    {
        Record(nameof(SaveAirliftReportAsync), airliftReport);
        if (airliftReport.Header?.AirliftTypeId == "TRIPLE")
            throw new ArgumentException("AirliftTypeId must be SINGLE or DOUBLE.", nameof(airliftReport));
        return Task.FromResult(Samples.AirliftReport());
    }
}

internal sealed class FakeReferenceDataRepository(CallLog log) : FakeRepository(log, "ReferenceData"), IReferenceDataRepository
{
    public Task<ReferenceData> GetReferenceDataAsync(CancellationToken cancellationToken = default)
    {
        Record(nameof(GetReferenceDataAsync));
        return Task.FromResult(Samples.ReferenceData());
    }
}

/// <summary>
/// The schema it reports is the registry's, minus one whole table
/// (HG_REF_AirliftType) and one column (HG_REF_CoreSize.CoreMm), so both of
/// the controller's schema-trimming paths show up in the snapshots.
/// </summary>
internal sealed class FakeReferenceTableRepository(CallLog log) : FakeRepository(log, "ReferenceTable"), IReferenceTableRepository
{
    public const string MissingRowId = "missing";
    public const string ExistingRowId = "R1";

    public Task<IReadOnlyDictionary<string, HashSet<string>>> GetSchemaAsync(CancellationToken cancellationToken = default)
    {
        Record(nameof(GetSchemaAsync));
        var schema = new Dictionary<string, HashSet<string>>(StringComparer.OrdinalIgnoreCase);
        foreach (var definition in ReferenceTableRegistry.All)
        {
            if (definition.Table == "HG_REF_AirliftType") continue;
            var columns = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { definition.KeyColumn };
            foreach (var column in definition.Columns)
            {
                if (definition.Table == "HG_REF_CoreSize" && column.Name == "CoreMm") continue;
                columns.Add(column.Name);
            }
            schema[definition.Table] = columns;
        }
        return Task.FromResult<IReadOnlyDictionary<string, HashSet<string>>>(schema);
    }

    public Task<IReadOnlyList<Dictionary<string, object?>>> GetRowsAsync(ReferenceTableDefinition definition, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetRowsAsync), definition);
        IReadOnlyList<Dictionary<string, object?>> rows = new[] { Row(definition, ExistingRowId, 1), Row(definition, "R2", 2) };
        return Task.FromResult(rows);
    }

    public Task<Dictionary<string, object?>?> SaveRowAsync(
        ReferenceTableDefinition definition, string? id, IReadOnlyDictionary<string, object?> values, CancellationToken cancellationToken = default)
    {
        Record(nameof(SaveRowAsync), definition, id, values);
        if (id == MissingRowId) return Task.FromResult<Dictionary<string, object?>?>(null);

        var saved = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase)
        {
            [definition.KeyColumn] = id ?? (object)42,
        };
        foreach (var (key, value) in values) saved[key] = value;
        return Task.FromResult<Dictionary<string, object?>?>(saved);
    }

    public Task<bool> DeleteRowAsync(ReferenceTableDefinition definition, string id, CancellationToken cancellationToken = default)
    {
        Record(nameof(DeleteRowAsync), definition, id);
        return Task.FromResult(id == ExistingRowId);
    }

    private static Dictionary<string, object?> Row(ReferenceTableDefinition definition, string id, int n)
    {
        var row = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase) { [definition.KeyColumn] = id };
        foreach (var column in definition.Columns)
        {
            row[column.Name] = (column.Kind, n) switch
            {
                (_, 2) when !column.Required => null,
                (ReferenceColumnKind.Integer, _) => n * 10,
                (ReferenceColumnKind.Number, _) => n * 1.25m,
                _ => column.Options?.FirstOrDefault() ?? $"{column.Name} {n}",
            };
        }
        return row;
    }
}

/// <summary>
/// DH-404 is not in the collar view, DH-DUP is in two projects; any other
/// hole saves, and only <see cref="Samples.HoleId"/> has an Input Report.
/// </summary>
internal sealed class FakeWellcadImportRepository(CallLog log) : FakeRepository(log, "WellcadImport"), IWellcadImportRepository
{
    public const string DuplicateHoleId = "DH-DUP";

    public Task<SavedWellcadRow?> GetAsync(string drillHoleId, CancellationToken cancellationToken = default)
    {
        Record(nameof(GetAsync), drillHoleId);
        return Task.FromResult(drillHoleId == Samples.HoleId
            ? new SavedWellcadRow
            {
                DrillHoleId = Samples.HoleId, SourceWellId = "DH-001_", SourceFileName = "dh001.wcl",
                ImportedAtUtc = Samples.Modified, TopScreenRealisedM = 80.25m, BottomScreenRealisedM = 110.5m,
                FinalDepthM = null, CementPlugTopM = 1.5m, ClayPlugTopM = null, GravelTopM = 75m,
            }
            : null);
    }

    public Task<WellcadSaveResult> SaveAsync(
        string drillHoleId, string sourceWellId, string sourceFileName,
        IReadOnlyList<KeyValuePair<string, decimal>> columns, CancellationToken cancellationToken = default)
    {
        Record(nameof(SaveAsync), drillHoleId, sourceWellId, sourceFileName, columns);
        if (drillHoleId == Samples.MissingHoleId)
            return Task.FromResult(new WellcadSaveResult(WellcadSaveStatus.HoleNotFound, null, false));
        if (drillHoleId == DuplicateHoleId)
            return Task.FromResult(new WellcadSaveResult(WellcadSaveStatus.HoleInSeveralProjects, null, false));

        var values = columns.ToDictionary(pair => pair.Key, pair => (decimal?)pair.Value);
        decimal? Get(string column) => values.TryGetValue(column, out var value) ? value : null;
        var row = new SavedWellcadRow
        {
            DrillHoleId = drillHoleId, SourceWellId = sourceWellId, SourceFileName = sourceFileName,
            ImportedAtUtc = Samples.Created,
            TopScreenRealisedM = Get("TopScreenRealisedM"), BottomScreenRealisedM = Get("BottomScreenRealisedM"),
            FinalDepthM = Get("FinalDepthM"), CementPlugTopM = Get("CementPlugTopM"),
            ClayPlugTopM = Get("ClayPlugTopM"), GravelTopM = Get("GravelTopM"),
        };
        return Task.FromResult(new WellcadSaveResult(WellcadSaveStatus.Saved, row, drillHoleId == Samples.HoleId));
    }
}
