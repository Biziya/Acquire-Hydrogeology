using Dapper;

namespace hydrogeology_aquire_backend.Infrastructure.Data
{
    /// <summary>
    /// Reads which dbo tables and columns the database actually has, from
    /// INFORMATION_SCHEMA. Used to check the reference-table registry against
    /// a database that may not have every migration applied.
    /// <para>
    /// Read once per process and then cached: the schema only changes when a
    /// migration is run, and that is followed by an app restart. A failed read
    /// is not cached, so the next call tries again.
    /// </para>
    /// </summary>
    public sealed class DatabaseSchemaReader
    {
        private readonly ISqlConnectionFactory _connectionFactory;
        private readonly object _gate = new();
        private Task<IReadOnlyDictionary<string, HashSet<string>>>? _schema;

        public DatabaseSchemaReader(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        /// <summary>
        /// dbo table name to its column names, both case-insensitive. Callers
        /// share the cached sets and must not modify them.
        /// </summary>
        public Task<IReadOnlyDictionary<string, HashSet<string>>> ReadDboColumnsAsync(
            CancellationToken cancellationToken = default)
        {
            Task<IReadOnlyDictionary<string, HashSet<string>>> schema;
            lock (_gate)
            {
                if (_schema is null || _schema.IsFaulted || _schema.IsCanceled)
                    _schema = ReadAsync();
                schema = _schema;
            }

            // The shared read is not tied to one caller's token; a caller that
            // gives up just stops waiting for it.
            return schema.WaitAsync(cancellationToken);
        }

        private async Task<IReadOnlyDictionary<string, HashSet<string>>> ReadAsync()
        {
            const string sql = @"
SELECT  TABLE_NAME  AS TableName,
        COLUMN_NAME AS ColumnName
FROM    INFORMATION_SCHEMA.COLUMNS
WHERE   TABLE_SCHEMA = 'dbo';";

            using var connection =
                await _connectionFactory.CreateOpenConnectionAsync();

            var rows = await connection.QueryAsync<(string TableName, string ColumnName)>(
                new CommandDefinition(sql));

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
    }
}
