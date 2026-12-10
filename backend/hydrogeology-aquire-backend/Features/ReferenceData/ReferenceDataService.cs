namespace hydrogeology_aquire_backend.Features.ReferenceData
{
    public class ReferenceDataService
    {
        private readonly IReferenceDataRepository _repository;

        public ReferenceDataService(IReferenceDataRepository repository)
        {
            _repository = repository;
        }

        public Task<ReferenceData> GetReferenceDataAsync(CancellationToken cancellationToken = default)
        {
            return _repository.GetReferenceDataAsync(cancellationToken);
        }
    }
}
