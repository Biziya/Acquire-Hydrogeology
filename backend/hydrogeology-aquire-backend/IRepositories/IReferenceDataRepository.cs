using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface IReferenceDataRepository
    {
        Task<ReferenceData> GetReferenceDataAsync(CancellationToken cancellationToken = default);
    }
}
