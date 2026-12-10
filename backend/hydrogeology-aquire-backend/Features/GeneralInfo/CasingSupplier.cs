namespace hydrogeology_aquire_backend.Features.GeneralInfo
{
    public class CasingSupplier
    {
        public string Id { get; set; } = string.Empty;
        public string? UpperCasingSupperId { get; set; }
        public string? CrossoverSupplierId { get; set; }
        public string? LowerCasingSupplierId { get; set; }
        public string? CentraliserSupplierId { get; set; }
        public string? ScreenSupplierId { get; set; }
        public string? ClaySupplierId { get; set; }
        public string? GravelSupplierId { get; set; }
        public string? CementSupplierId { get; set; }
        public string? GelCementSupplierId { get; set; }
    }
}
