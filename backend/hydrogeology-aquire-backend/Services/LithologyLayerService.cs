using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Services
{
    public class LithologyLayerService
    {
        private readonly ILithologyLayerRepository _repository;

        public LithologyLayerService(ILithologyLayerRepository lithologyLayerRepository)
        {
            _repository = lithologyLayerRepository;
        }

        public Task<List<LithologyLayer>> GetLithologyLayersAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            return _repository.GetLithologyLayersByDrillHoleIdAsync(drillHoleId, cancellationToken);
        }

        public Task<List<LithologyLayer>> ReplaceLithologyLayersAsync(
            string drillHoleId,
            IReadOnlyCollection<LithologyLayer> layers,
            CancellationToken cancellationToken = default)
        {
            return _repository.ReplaceLithologyLayersAsync(drillHoleId, layers, cancellationToken);
        }
    }
}
