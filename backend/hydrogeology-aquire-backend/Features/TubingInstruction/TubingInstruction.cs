namespace hydrogeology_aquire_backend.Features.TubingInstruction
{
    // Imported inside the namespace: at file level a sibling feature
    // namespace of the same name would hide these types (CS0118).
    using hydrogeology_aquire_backend.Features.Shared;

    public class TubingInstruction
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        public string DrillHoleId { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public decimal? DiameterDn { get; set; }
        public decimal? DiameterOd { get; set; }
        public decimal? TemperatureControl { get; set; }
        public string ScreenMaterial { get; set; } = string.Empty;
        public int? CentralizerCount { get; set; }        
        public decimal? GroundLevelDepth { get; set; }
        public decimal? TubingTopDepth { get; set; }
        public decimal? TubingBottomDepth { get; set; }
        public decimal? ScreenTopDepth { get; set; }
        public decimal? ScreenBottomDepth { get; set; }
        public decimal? GravelTopDepth { get; set; }
        public decimal? GravelBottomDepth { get; set; }
        public decimal? TotalDepth { get; set; }
        public decimal? WaterLevelDepth { get; set; }
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;
        // Set by the database on successful insert/update; old records may be null.
        public DateTime? ModifiedDate { get; set; }
        public virtual DrillHole? DrillHole { get; set; }
        public List<TubingInterval>? Intervals { get; set; } = new();

    }
}
