namespace hydrogeology_aquire_backend.Features.TubingInstruction
{
    public class TubingInstructionService
    {
        private readonly ITubingInstructionRepository _tubingInstructionRepository;

        public TubingInstructionService(ITubingInstructionRepository tubingInstructionRepository)
        {
            _tubingInstructionRepository = tubingInstructionRepository;
        }

        public Task<List<TubingInstruction>> GetTubingInstructionsAsync(
            CancellationToken cancellationToken = default)
        {
            return _tubingInstructionRepository.GetTubingInstructionsAsync(cancellationToken);
        }

        public Task<TubingInstruction?> GetTubingInstructionByDrillholeIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            return _tubingInstructionRepository.GetTubingInstructionByDrillHoleIdAsync(
                drillHoleId, cancellationToken);
        }

        public Task<TubingInstruction> SaveTubingInstructionAsync(
            TubingInstruction tubingInstruction,
            CancellationToken cancellationToken = default)
        {
            return _tubingInstructionRepository.SaveTubingInstructionAsync(
                tubingInstruction, cancellationToken);
        }
    }
}
