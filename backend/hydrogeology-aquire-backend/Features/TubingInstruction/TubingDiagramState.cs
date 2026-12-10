namespace hydrogeology_aquire_backend.Features.TubingInstruction
{
    public class TubingDiagramState
    {
        public decimal GroundLevelDepth { get; set; }
        public decimal TubingTopDepth { get; set; }
        public decimal TubingBottomDepth { get; set; }
        public decimal ScreenTopDepth { get; set; }
        public decimal ScreenBottomDepth { get; set; }
        public decimal GravelTopDepth { get; set; }
        public decimal GravelBottomDepth { get; set; }
        public decimal TotalDepth { get; set; }
        public decimal? WaterLevelDepth { get; set; }

    }
}
