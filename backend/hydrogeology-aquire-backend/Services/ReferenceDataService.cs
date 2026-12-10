using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Services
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
