using System.Data;

namespace hydrogeology_aquire_backend.Infrastructure.Data
{
    /// <summary>
    /// Creates open connections to the application database.
    /// Injected into repositories so they do not each have to read configuration.
    /// </summary>
    public interface ISqlConnectionFactory
    {
        Task<IDbConnection> CreateOpenConnectionAsync(CancellationToken cancellationToken = default);
    }
}
