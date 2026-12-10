namespace hydrogeology_aquire_backend.Features.ReferenceData
{
    public interface IReferenceDataRepository
    {
        Task<ReferenceData> GetReferenceDataAsync(CancellationToken cancellationToken = default);
    }
}
