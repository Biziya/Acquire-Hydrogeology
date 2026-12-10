using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface IInputReportRepository
    {
        /// <summary>
        /// The input report for the hole, or null when none has been started.
        /// </summary>
        Task<InputReport?> GetInputReportByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default);

        /// <summary>
        /// Inserts or updates the report for the hole and replaces its
        /// development runs and additional work with the supplied sets.
        /// </summary>
        Task<InputReport> SaveInputReportAsync(
            InputReport inputReport,
            CancellationToken cancellationToken = default);
    }
}
