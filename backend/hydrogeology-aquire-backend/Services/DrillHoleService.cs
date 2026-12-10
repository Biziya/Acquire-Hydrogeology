using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Services
{
    public class DrillHoleService
    {
        private readonly IDrillHoleRepository _repository;

        public DrillHoleService(IDrillHoleRepository repository)
        {
            _repository = repository;
        }

        public Task<List<DrillHole>> GetDrillHolesByProjectAsync(
            string projectId,
            CancellationToken cancellationToken = default)
        {
            return _repository.GetDrillHolesByProjectAsync(projectId, cancellationToken);
        }

        public Task<DrillHole?> GetDrillHoleByIdAsync(
            string holeId,
            CancellationToken cancellationToken = default)
        {
            return _repository.GetDrillHoleByIdAsync(holeId, cancellationToken);
        }
    }
}
