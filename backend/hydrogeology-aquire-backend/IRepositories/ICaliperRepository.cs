using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface ICaliperRepository
    {
        /// <summary>
        /// The caliper log for the hole, or null when none has been imported.
        /// </summary>
        Task<CaliperLog?> GetCaliperLogByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default);

        /// <summary>
        /// Inserts or updates the log for the hole and replaces its readings
        /// with the supplied set.
        /// </summary>
        Task<CaliperLog> SaveCaliperLogAsync(
            CaliperLog caliperLog,
            CancellationToken cancellationToken = default);

        /// <summary>
        /// Removes the log and its readings. Re-importing a LAS replaces the
        /// whole log, so the page needs a way to clear one outright.
        /// </summary>
        Task<bool> DeleteCaliperLogByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default);
    }
}
