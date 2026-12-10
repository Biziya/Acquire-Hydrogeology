using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface IDrillHoleRepository
    {
        Task<List<DrillHole>> GetDrillHolesByProjectAsync(string projectId, CancellationToken cancellationToken = default);
        Task<DrillHole?> GetDrillHoleByIdAsync(string holeId, CancellationToken cancellationToken = default);
    }
}
