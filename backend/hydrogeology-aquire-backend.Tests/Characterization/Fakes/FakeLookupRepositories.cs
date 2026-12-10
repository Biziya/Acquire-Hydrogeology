using hydrogeology_aquire_backend.Features.Airlift;
using hydrogeology_aquire_backend.Features.ReferenceData;
using hydrogeology_aquire_backend.Features.ReferenceTables;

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
