using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface ITubingInstructionRepository
    {
        Task<List<TubingInstruction>> GetTubingInstructionsAsync(
            CancellationToken cancellationToken = default);

        Task<TubingInstruction?> GetTubingInstructionByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default);

        /// <summary>
        /// Inserts or updates the instruction for the hole and replaces its
        /// intervals with the supplied set.
        /// </summary>
        Task<TubingInstruction> SaveTubingInstructionAsync(
            TubingInstruction tubingInstruction,
            CancellationToken cancellationToken = default);
    }
}
