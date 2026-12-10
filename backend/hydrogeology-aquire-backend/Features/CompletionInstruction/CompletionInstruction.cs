namespace hydrogeology_aquire_backend.Features.CompletionInstruction
{
    // Imported inside the namespace: at file level a sibling feature
    // namespace of the same name would hide these types (CS0118).
    using hydrogeology_aquire_backend.Features.Shared;

    public class CompletionInstruction
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        public string DrillHoleId { get; set; } = string.Empty;
        public decimal? GroundLevelDepth { get; set; }
        public decimal? TubingBottomDepth { get; set; }
        public DateTime? CreatedDate { get; set; }
        public DateTime? ModifiedDate { get; set; }
        public List<FillingMaterial> FillingMaterials { get; set; } = new();
        public List<TubingInterval> TubingIntervals { get; set; } = new();
        public virtual DrillHole? DrillHole { get; set; }
    }
}