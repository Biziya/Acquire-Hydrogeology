using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface IProjectRepository
    {
        Task<List<Project>> GetProjectsAsync(CancellationToken cancellationToken = default);
        Task<Project?> GetProjectByHoleIdAsync(string holeId, CancellationToken cancellationToken = default);
    }
}
