namespace hydrogeology_aquire_backend.Features.CompletionInstruction
{
    public interface ICompletionInstructionRepository
    {
        /// <summary>
        /// The completion instruction for the hole, or null when none has been
        /// recorded yet. A hole has at most one.
        /// </summary>
        Task<CompletionInstruction?> GetCompletionInstructionByDrillholeIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default);

        /// <summary>
        /// Inserts or updates the instruction for the hole and replaces its
        /// filling materials with the supplied set.
        /// </summary>
        Task<CompletionInstruction> SaveCompletionInstructionAsync(
            CompletionInstruction completionInstruction,
            CancellationToken cancellationToken = default);
    }
}
