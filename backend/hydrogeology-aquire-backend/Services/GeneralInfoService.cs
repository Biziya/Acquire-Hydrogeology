using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Services
{
    public class GeneralInfoService
    {
        private readonly IGeneralInfoRepository _generalInfoRepository;

        public GeneralInfoService(IGeneralInfoRepository generalInfoRepository)
        {
            _generalInfoRepository = generalInfoRepository;
        }

        public Task<GeneralInfo?> GetGeneralInfo(
            string holeId,
            CancellationToken cancellationToken = default)
        {
            return _generalInfoRepository.GetGeneralInfoAsync(holeId, cancellationToken);
        }

        public Task<GeneralInfo> SaveGeneralInfoAsync(
            GeneralInfo generalInfo,
            CancellationToken cancellationToken = default)
        {
            return _generalInfoRepository.SaveGeneralInfo(generalInfo, cancellationToken);
        }
    }
}
