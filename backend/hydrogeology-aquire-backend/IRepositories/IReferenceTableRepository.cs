using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface IReferenceTableRepository
    {
        /// <summary>dbo tables and their columns, for checking the registry against.</summary>
        Task<IReadOnlyDictionary<string, HashSet<string>>> GetSchemaAsync(
            CancellationToken cancellationToken = default);

        Task<IReadOnlyList<Dictionary<string, object?>>> GetRowsAsync(
            ReferenceTableDefinition definition,
            CancellationToken cancellationToken = default);

        /// <summary>
        /// Inserts or updates one row, and returns it as stored.
        /// <para>
        /// <paramref name="id"/> is null only for an insert into a table
        /// whose key the database generates.
        /// </para>
        /// </summary>
        Task<Dictionary<string, object?>?> SaveRowAsync(
            ReferenceTableDefinition definition,
            string? id,
            IReadOnlyDictionary<string, object?> values,
            CancellationToken cancellationToken = default);

        Task<bool> DeleteRowAsync(
            ReferenceTableDefinition definition,
            string id,
            CancellationToken cancellationToken = default);
    }
}
