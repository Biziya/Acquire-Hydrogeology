namespace hydrogeology_aquire_backend.Features.GeneralInfo
{
    public class DrillingInstruction
    {
        public string Id { get; set; } = string.Empty;
        public string HoleId { get; set; } = string.Empty;
        public string? RigId { get; set; }
        public double? FinalDepthInstruction { get; set; }
        public string? DiameterId { get; set; }
        public bool? Coring { get; set; }
        public double? TopCoringDepth { get; set; }
        public double? BottomCoringDepth { get; set; }
    }
}
