namespace hydrogeology_aquire_backend.Features.DrillHole
{
    // Imported inside the namespace: at file level a sibling feature
    // namespace of the same name would hide these types (CS0118).
    using hydrogeology_aquire_backend.Features.Shared;

    public interface IDrillHoleRepository
    {
        Task<List<DrillHole>> GetDrillHolesByProjectAsync(string projectId, CancellationToken cancellationToken = default);
        Task<DrillHole?> GetDrillHoleByIdAsync(string holeId, CancellationToken cancellationToken = default);
    }
}
