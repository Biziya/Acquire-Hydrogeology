using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Services
{
    public class ProjectService
    {
        private readonly IProjectRepository _repository;

        public ProjectService(IProjectRepository repository)
        {
            _repository = repository;
        }

        public Task<List<Project>> GetProjectsAsync(CancellationToken cancellationToken = default)
        {
            return _repository.GetProjectsAsync(cancellationToken);
        }

        public Task<Project?> GetProjectByHoleIdAsync(
            string holeId,
            CancellationToken cancellationToken = default)
        {
            // Previously returned null literally, which made the awaiting
            // controller throw a NullReferenceException.
            return _repository.GetProjectByHoleIdAsync(holeId, cancellationToken);
        }
    }
}
