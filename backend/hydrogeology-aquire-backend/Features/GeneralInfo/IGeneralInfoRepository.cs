namespace hydrogeology_aquire_backend.Features.GeneralInfo
{
    public interface IGeneralInfoRepository
    {
        Task<GeneralInfo?> GetGeneralInfoAsync(string holeId, CancellationToken cancellationToken = default);
        Task<GeneralInfo> SaveGeneralInfo(GeneralInfo generalInfo, CancellationToken cancellationToken = default);
    }
}
