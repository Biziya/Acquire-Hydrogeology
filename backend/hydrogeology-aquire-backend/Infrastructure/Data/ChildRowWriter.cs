using System.Data;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using Dapper;

namespace hydrogeology_aquire_backend.Infrastructure.Data
{
    /// <summary>
    /// Inserts a set of child rows with multi-row <c>INSERT ... VALUES (...), (...)</c>
    /// statements instead of one statement per row.
    /// <para>
    /// Takes the repository's existing single-row INSERT and repeats its VALUES
    /// tuple once per row, suffixing each placeholder with the row number
    /// (<c>@Id</c> becomes <c>@Id_0</c>, <c>@Id_1</c>, ...). Rows keep their
    /// order and their values; parameters get the same DbType Dapper would
    /// have given the row object's property, null values included.
    /// </para>
    /// <para>
    /// A statement holds at most 1000 rows (SQL Server's limit for a VALUES
    /// list) and 2000 parameters (the limit is 2100 per command).
    /// </para>
    /// </summary>
    public static partial class ChildRowWriter
    {
        private const int MaxRowsPerStatement = 1000;
        private const int MaxParametersPerStatement = 2000;

        [GeneratedRegex(@"^(?<prefix>.*\bVALUES\s*)\((?<tuple>[^)]*)\)\s*;?\s*$", RegexOptions.Singleline)]
        private static partial Regex SingleRowInsert();

        [GeneratedRegex(@"@(\w+)")]
        private static partial Regex Placeholder();

        /// <summary>
        /// <c>insertSql</c> is a single-row <c>INSERT INTO t (...) VALUES (@A, @B, ...);</c>;
        /// <c>rows</c> are objects of one type with a property per placeholder.
        /// </summary>
        public static async Task InsertAsync<TRow>(
            IDbConnection connection,
            IDbTransaction transaction,
            string insertSql,
            IReadOnlyList<TRow> rows,
            CancellationToken cancellationToken)
        {
            if (rows.Count == 0) return;

            var match = SingleRowInsert().Match(insertSql);
            if (!match.Success)
                throw new ArgumentException("Expected a single-row INSERT ... VALUES (...) statement.", nameof(insertSql));

            var prefix = match.Groups["prefix"].Value;
            var tuple = match.Groups["tuple"].Value;
            var rowType = rows[0]!.GetType();
            var properties = Placeholder().Matches(tuple)
                .Select(placeholder => placeholder.Groups[1].Value)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Select(name => (Name: name, Property: rowType.GetProperty(
                    name, BindingFlags.Public | BindingFlags.Instance | BindingFlags.IgnoreCase)
                    ?? throw new ArgumentException($"Row type has no property for @{name}.", nameof(rows))))
                .ToList();

            var rowsPerStatement = Math.Min(MaxRowsPerStatement, MaxParametersPerStatement / properties.Count);

            for (var start = 0; start < rows.Count; start += rowsPerStatement)
            {
                var count = Math.Min(rowsPerStatement, rows.Count - start);
                var sql = new StringBuilder(prefix);
                var parameters = new DynamicParameters();

                for (var i = 0; i < count; i++)
                {
                    var row = rows[start + i];
                    if (i > 0) sql.Append(",\n    ");
                    sql.Append('(').Append(Placeholder().Replace(tuple, $"@${{1}}_{i}")).Append(')');

                    foreach (var (name, property) in properties)
                    {
                        var value = property.GetValue(row);
                        parameters.Add($"{name}_{i}", value, value is null ? DbTypeOf(property.PropertyType) : null);
                    }
                }

                sql.Append(';');
                await connection.ExecuteAsync(new CommandDefinition(
                    sql.ToString(), parameters, transaction, cancellationToken: cancellationToken));
            }
        }

        /// <summary>
        /// The DbType Dapper gives a property of this type. Only needed for nulls:
        /// for a value Dapper infers the same type from the value itself.
        /// DateTime and TimeSpan get none (null): Dapper leaves those to the
        /// provider, so a null one goes out untyped exactly as before.
        /// </summary>
        private static DbType? DbTypeOf(Type type) =>
            (Nullable.GetUnderlyingType(type) ?? type) switch
            {
                var t when t == typeof(string) => DbType.String,
                var t when t == typeof(decimal) => DbType.Decimal,
                var t when t == typeof(int) => DbType.Int32,
                var t when t == typeof(long) => DbType.Int64,
                var t when t == typeof(short) => DbType.Int16,
                var t when t == typeof(bool) => DbType.Boolean,
                var t when t == typeof(double) => DbType.Double,
                var t when t == typeof(DateTime) => null,
                var t when t == typeof(TimeSpan) => null,
                var t when t == typeof(Guid) => DbType.Guid,
                var t => throw new NotSupportedException($"No DbType mapping for {t.Name}."),
            };
    }
}
