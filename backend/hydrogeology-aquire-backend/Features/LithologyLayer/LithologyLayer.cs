namespace hydrogeology_aquire_backend.Features.LithologyLayer
{
    public class LithologyLayer
    {
        public string Id { get; set; } = string.Empty;
        public string DrillHoleId { get; set; } = string.Empty;
        public decimal? FromDepth { get; set; }
        public decimal? ToDepth { get; set; }
        public string? LithologyType { get; set; }
        public string? Description { get; set; }
    }
}
