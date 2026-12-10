namespace hydrogeology_aquire_backend.Features.Project
{
    // Imported inside the namespace: at file level a sibling feature
    // namespace of the same name would hide these types (CS0118).
    using hydrogeology_aquire_backend.Features.Shared;

    public class Project
    {
        public string ProjectId { get; set; } = string.Empty;
        public List<DrillHole> DrillHoles { get; set; } = new();
    }
}
