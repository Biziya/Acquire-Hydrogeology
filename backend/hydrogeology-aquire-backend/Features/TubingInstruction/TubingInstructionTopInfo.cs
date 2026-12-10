namespace hydrogeology_aquire_backend.Features.TubingInstruction
{
    public class TubingInstructionTopInfo
    {
        public string Description { get; set; } = string.Empty;
        public decimal DiameterDn { get; set; }
        public decimal DiameterOd { get; set; }
        public decimal TemperatureControl { get; set; }
        public string MaximumMaterial { get; set; } = string.Empty;
        public decimal ScreenSlotMm { get; set; }
        public string GravelSizeMm { get; set; } = string.Empty;
        public int? CentralizerCount { get; set; }
        public string? ThreadType { get; set; }
        public string? Rig { get; set; }
    }
}
