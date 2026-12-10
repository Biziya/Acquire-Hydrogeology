using System.Data;
using Microsoft.Data.SqlClient;

namespace hydrogeology_aquire_backend.Infrastructure.Data
{
    public sealed class SqlConnectionFactory : ISqlConnectionFactory
    {
        public const string ConnectionName = "DefaultConnection";

        private readonly string _connectionString;

        public SqlConnectionFactory(IConfiguration configuration)
        {
            _connectionString =
                configuration.GetConnectionString(ConnectionName)
                ?? throw new InvalidOperationException(
                    $"Connection string '{ConnectionName}' was not found.");
        }

        public async Task<IDbConnection> CreateOpenConnectionAsync(CancellationToken cancellationToken = default)
        {
            var connection = new SqlConnection(_connectionString);
            await connection.OpenAsync(cancellationToken);
            return connection;
        }
    }
}
