using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface IGeneralInfoRepository
    {
        Task<GeneralInfo?> GetGeneralInfoAsync(string holeId, CancellationToken cancellationToken = default);
        Task<GeneralInfo> SaveGeneralInfo(GeneralInfo generalInfo, CancellationToken cancellationToken = default);
    }
}
