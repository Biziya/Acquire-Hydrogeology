using Dapper;

namespace hydrogeology_aquire_backend.Infrastructure.Data
{
    /// <summary>
    /// Reads which dbo tables and columns the database actually has, from
    /// INFORMATION_SCHEMA. Used to check the reference-table registry against
    /// a database that may not have every migration applied.
    /// </summary>
    public sealed class DatabaseSchemaReader
    {
        private readonly ISqlConnectionFactory _connectionFactory;

        public DatabaseSchemaReader(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        /// <summary>dbo table name to its column names, both case-insensitive.</summary>
        public async Task<IReadOnlyDictionary<string, HashSet<string>>> ReadDboColumnsAsync(
            CancellationToken cancellationToken = default)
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
    }
}
