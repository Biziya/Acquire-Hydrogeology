namespace hydrogeology_aquire_backend.Features.CompletionInstruction
{
    public class CompletionInstructionService
    {
        private readonly ICompletionInstructionRepository _completionInstructionRepository;

        public CompletionInstructionService(
            ICompletionInstructionRepository completionInstructionRepository)
        {
            _completionInstructionRepository = completionInstructionRepository;
        }

        public Task<CompletionInstruction?> GetCompletionInstructionByDrillholeIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            return _completionInstructionRepository
                .GetCompletionInstructionByDrillholeIdAsync(drillHoleId, cancellationToken);
        }

        public Task<CompletionInstruction> SaveCompletionInstructionAsync(
            CompletionInstruction completionInstruction,
            CancellationToken cancellationToken = default)
        {
            return _completionInstructionRepository
                .SaveCompletionInstructionAsync(completionInstruction, cancellationToken);
        }
    }
}
