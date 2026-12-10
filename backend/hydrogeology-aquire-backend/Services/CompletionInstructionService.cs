using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Services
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
