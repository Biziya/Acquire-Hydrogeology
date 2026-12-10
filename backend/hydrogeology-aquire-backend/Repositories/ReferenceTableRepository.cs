using System.Data;
using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Repositories
{
    /// <summary>
    /// Reads and writes any table in <c>ReferenceTableRegistry</c>.
    /// <para>
    /// Table and column names cannot be passed as parameters, so they are
    /// interpolated into the SQL. That is safe here, and only here, because
    /// every name comes from the registry — a compile-time list — and never
    /// from the request. The controller resolves the caller's key to a
    /// definition first and refuses anything it does not recognise, so an
    /// arbitrary string can never reach this class.
    /// </para>
    /// <para>Values are always parameterised.</para>
    /// </summary>
    public class ReferenceTableRepository : IReferenceTableRepository
    {
        private readonly ISqlConnectionFactory _connectionFactory;

        public ReferenceTableRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        /// <summary>
        /// Brackets a name from the registry. Belt and braces: these names
        /// are already trusted, but a stray bracket would break the quoting,
        /// so it is rejected outright rather than escaped.
        /// </summary>
        private static string Quote(string name)
        {
            if (name.Contains('[') || name.Contains(']'))
                throw new InvalidOperationException(
                    $"Reference identifier '{name}' is not valid.");

            return $"[{name}]";
        }

        private static string ColumnList(ReferenceTableDefinition definition) =>
            string.Join(", ",
                new[] { Quote(definition.KeyColumn) }
                    .Concat(definition.Columns.Select(column => Quote(column.Name))));

        /// <summary>
        /// Dapper hands back rows as <c>dynamic</c>, which is really a
        /// DapperRow implementing IDictionary. The parameter is typed
        /// <c>object</c> rather than <c>dynamic</c> on purpose: a dynamic
        /// argument makes the whole call dynamic-bound, so the result type
        /// is inferred as <c>dynamic</c> too and a Select over it yields
        /// List&lt;dynamic&gt; instead of the element type.
        /// </summary>
        private static Dictionary<string, object?> ToDictionary(object row) =>
            new((IDictionary<string, object?>)row, StringComparer.OrdinalIgnoreCase);

        /// <summary>
        /// Which of the registry's tables and columns this database
        /// actually has.
        /// <para>
        /// The registry describes the schema after 06_ReferenceTableEditing
        /// has run. Against a database where it has not, selecting a column
        /// that does not exist is a SqlException and the whole page fails
        /// with a 500 — which says nothing about the missing migration.
        /// Asking INFORMATION_SCHEMA first turns that into a page that
        /// shows what it can and names what is absent.
        /// </para>
        /// </summary>
        public async Task<IReadOnlyDictionary<string, HashSet<string>>>
            GetSchemaAsync(CancellationToken cancellationToken = default)
        {
            const string sql = @"
SELECT  TABLE_NAME  AS TableName,
        COLUMN_NAME AS ColumnName
FROM    INFORMATION_SCHEMA.COLUMNS
WHERE   TABLE_SCHEMA = 'dbo';";

            using var connection =
                await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);

            var rows = await connection.QueryAsync<(string TableName, string ColumnName)>(
                new CommandDefinition(sql, cancellationToken: cancellationToken));

            var schema = new Dictionary<string, HashSet<string>>(
                StringComparer.OrdinalIgnoreCase);

            foreach (var (table, column) in rows)
            {
                if (!schema.TryGetValue(table, out var columns))
                {
                    columns = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                    schema[table] = columns;
                }

                columns.Add(column);
            }

            return schema;
        }

        public async Task<IReadOnlyList<Dictionary<string, object?>>> GetRowsAsync(
            ReferenceTableDefinition definition,
            CancellationToken cancellationToken = default)
        {
            var sql =
                $"SELECT {ColumnList(definition)} " +
                $"FROM dbo.{Quote(definition.Table)} " +
                $"ORDER BY {definition.OrderBy};";

            using var connection =
                await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);

            var rows = await connection.QueryAsync(
                new CommandDefinition(sql, cancellationToken: cancellationToken));

            // Cast to object first so the Select is statically bound and
            // produces List<Dictionary<string, object?>> rather than
            // List<dynamic>, which will not convert to the return type.
            return rows
                .Cast<object>()
                .Select(ToDictionary)
                .ToList();
        }

        public async Task<Dictionary<string, object?>?> SaveRowAsync(
            ReferenceTableDefinition definition,
            string? id,
            IReadOnlyDictionary<string, object?> values,
            CancellationToken cancellationToken = default)
        {
            /*
             * Only columns the registry declares are written. Anything else
             * in the payload is ignored rather than rejected, so a client
             * sending a field from an older release cannot fail the save.
             */
            var writable = definition.Columns
                .Where(column => values.ContainsKey(column.Name))
                .ToList();

            var parameters = new DynamicParameters();

            foreach (var column in writable)
                parameters.Add($"@{column.Name}", values[column.Name]);

            var writableColumns = string.Join(", ",
                writable.Select(column => Quote(column.Name)));

            var writableValues = string.Join(", ",
                writable.Select(column => $"@{column.Name}"));

            string sql;

            if (id is null)
            {
                /*
                 * A new row on a table whose key the database generates.
                 *
                 * Not a MERGE: the key column must be left out of the
                 * INSERT altogether - naming it raises error 544, "Cannot
                 * insert explicit value for identity column" - and there is
                 * nothing to match a MERGE on, because the row has no key
                 * until SQL Server picks one.
                 *
                 * SCOPE_IDENTITY rather than @@IDENTITY: the latter would
                 * return a key generated by a trigger on some other table.
                 */
                if (!definition.IdentityKey)
                    throw new InvalidOperationException(
                        $"'{definition.Key}' has no identity key, so a new "
                        + "row needs an id from the caller.");

                // A table with nothing but a key would insert no columns.
                var insert = writable.Count > 0
                    ? $"INSERT INTO dbo.{Quote(definition.Table)} ({writableColumns})\n"
                      + $"    VALUES ({writableValues});"
                    : $"INSERT INTO dbo.{Quote(definition.Table)} DEFAULT VALUES;";

                sql = $@"
{insert}

SELECT {ColumnList(definition)}
FROM   dbo.{Quote(definition.Table)}
WHERE  {Quote(definition.KeyColumn)} = CAST(SCOPE_IDENTITY() AS int);";
            }
            else
            {
                parameters.Add("@Id", id, DbType.String);

                /*
                 * An edit, or an insert into a table that still has a
                 * string key.
                 *
                 * MERGE so both take the same path, as every other save in
                 * this app does. With no editable columns the MATCHED
                 * branch would be empty, which is a syntax error, so it is
                 * left out entirely.
                 *
                 * An identity table gets no NOT MATCHED branch: that branch
                 * would name the key column, and its inserts go through the
                 * path above instead. The branch never fired for an
                 * identity table anyway, since the caller is editing a row
                 * that already exists.
                 */
                var matchedBranch = writable.Count > 0
                    ? $"WHEN MATCHED THEN UPDATE SET " + string.Join(", ",
                        writable.Select(column =>
                            $"t.{Quote(column.Name)} = @{column.Name}")) + "\n"
                    : string.Empty;

                var notMatchedBranch = definition.IdentityKey
                    ? string.Empty
                    : "WHEN NOT MATCHED THEN INSERT ("
                      + Quote(definition.KeyColumn)
                      + (writable.Count > 0 ? $", {writableColumns}" : string.Empty)
                      + ")\n    VALUES (@Id"
                      + (writable.Count > 0 ? $", {writableValues}" : string.Empty)
                      + ")";

                sql = $@"
MERGE dbo.{Quote(definition.Table)} AS t
USING (SELECT @Id AS Id) AS s
    ON t.{Quote(definition.KeyColumn)} = s.Id
{matchedBranch}{notMatchedBranch};

SELECT {ColumnList(definition)}
FROM   dbo.{Quote(definition.Table)}
WHERE  {Quote(definition.KeyColumn)} = @Id;";
            }

            using var connection =
                await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);

            // Typed as object for the same reason as above.
            object? saved = await connection.QueryFirstOrDefaultAsync(
                new CommandDefinition(sql, parameters, cancellationToken: cancellationToken));

            return saved is null ? null : ToDictionary(saved);
        }

        public async Task<bool> DeleteRowAsync(
            ReferenceTableDefinition definition,
            string id,
            CancellationToken cancellationToken = default)
        {
            var sql =
                $"DELETE FROM dbo.{Quote(definition.Table)} " +
                $"WHERE {Quote(definition.KeyColumn)} = @Id;";

            using var connection =
                await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);

            /*
             * A row another table points at raises a foreign key error here
             * rather than being quietly refused. That is deliberate:
             * SqlProblemDetailsHandler turns 547 into a message saying the
             * value is still in use, which beats pretending it worked.
             */
            var affected = await connection.ExecuteAsync(
                new CommandDefinition(
                    sql, new { Id = id }, cancellationToken: cancellationToken));

            return affected > 0;
        }
    }
}
