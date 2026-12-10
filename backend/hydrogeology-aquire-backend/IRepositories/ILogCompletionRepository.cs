using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface ILogCompletionRepository
    {
        /// <summary>
        /// The completion log for the hole, or null when none has been started.
        /// </summary>
        Task<LogCompletion?> GetLogCompletionByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default);

        /// <summary>
        /// Inserts or updates the log for the hole and replaces its rods and
        /// entries with the supplied sets.
        /// </summary>
        Task<LogCompletion> SaveLogCompletionAsync(
            LogCompletion logCompletion,
            CancellationToken cancellationToken = default);
    }
}
