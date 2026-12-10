namespace hydrogeology_aquire_backend.Features.DrillHole
{
    // Imported inside the namespace: at file level a sibling feature
    // namespace of the same name would hide these types (CS0118).
    using hydrogeology_aquire_backend.Features.Shared;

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
