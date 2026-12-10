namespace hydrogeology_aquire_backend.Features.Project
{
    public interface IProjectRepository
    {
        Task<List<Project>> GetProjectsAsync(CancellationToken cancellationToken = default);
        Task<Project?> GetProjectByHoleIdAsync(string holeId, CancellationToken cancellationToken = default);
    }
}
