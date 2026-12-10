namespace hydrogeology_aquire_backend.Features.GeneralInfo
{
    public class CasingInformation
    {
        public string Id { get; set; } = string.Empty;
        public double? NominalDiameterUpperCasing { get; set; }
        public bool? Reducer { get; set; }
        public double? NominalDiameterLowerCasing { get; set; }
        public int? NumberOfCentraliser { get; set; }
        public string? ThreadType { get; set; }
        public string? ScreenMaterial { get; set; }
        public double? ScreenSlot { get; set; }
    }
}
