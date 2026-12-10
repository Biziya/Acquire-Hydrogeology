namespace hydrogeology_aquire_backend.Models
{
    public class Project
    {
        public string ProjectId { get; set; } = string.Empty;
        public List<DrillHole> DrillHoles { get; set; } = new();
    }
}
