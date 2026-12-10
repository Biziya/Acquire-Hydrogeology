using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using hydrogeology_aquire_backend.Tests.Characterization.Fakes;

namespace hydrogeology_aquire_backend.Tests.Sql;

/// <summary>
/// Reconstructs the rows written by <c>INSERT INTO table (cols) VALUES (...)[, (...)]</c>
/// commands, whether sent one row per command or many rows per command, so
/// a change to how child rows are batched can be shown to write the same
/// rows, in the same order, with the same values and parameter types.
/// </summary>
internal static partial class InsertedRows
{
    [GeneratedRegex(@"^\s*INSERT INTO\s+(?<table>[\w.\[\]]+)\s*\((?<columns>[^)]*)\)\s*VALUES\s*(?<tuples>.*?);?\s*$", RegexOptions.Singleline)]
    private static partial Regex Insert();

    [GeneratedRegex(@"\(([^)]*)\)")]
    private static partial Regex Tuple();

    public static JsonObject ByTable(IEnumerable<RecordedCommand> commands)
    {
        var tables = new JsonObject();
        foreach (var command in commands)
        {
            var match = Insert().Match(command.Text);
            if (!match.Success) continue;

            var table = match.Groups["table"].Value;
            var columns = match.Groups["columns"].Value
                .Split(',', StringSplitOptions.TrimEntries)
                .Select(column => column.Trim('[', ']'))
                .ToArray();
            var parameters = command.Parameters.ToDictionary(
                p => p.Name.TrimStart('@'), p => p, StringComparer.OrdinalIgnoreCase);

            if (tables[table] is not JsonArray rows)
                tables[table] = rows = new JsonArray();

            foreach (Match tuple in Tuple().Matches(match.Groups["tuples"].Value))
            {
                var placeholders = tuple.Groups[1].Value.Split(',', StringSplitOptions.TrimEntries);
                var row = new JsonObject();
                for (var i = 0; i < columns.Length; i++)
                {
                    var (_, value, dbType) = parameters[placeholders[i].TrimStart('@')];
                    row[columns[i]] = new JsonObject
                    {
                        ["value"] = value is null ? null : JsonSerializer.SerializeToNode(value, value.GetType(), CallLog.JsonOptions),
                        ["dbType"] = dbType.ToString(),
                    };
                }
                rows.Add(row);
            }
        }
        return tables;
    }
}
