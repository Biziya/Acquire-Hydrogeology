using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface ILithologyLayerRepository
    {
        Task<List<LithologyLayer>> GetLithologyLayersByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default);

        /// <summary>
        /// Replaces every layer recorded against the hole with the supplied set.
        /// The UI edits the log as a whole, so a wholesale replace matches what
        /// the user actually did and avoids diffing rows client side.
        /// </summary>
        Task<List<LithologyLayer>> ReplaceLithologyLayersAsync(
            string drillHoleId,
            IReadOnlyCollection<LithologyLayer> layers,
            CancellationToken cancellationToken = default);
    }
}
