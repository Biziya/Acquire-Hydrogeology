namespace hydrogeology_aquire_backend.Features.GeneralInfo
{
    // Imported inside the namespace: at file level a sibling feature
    // namespace of the same name would hide these types (CS0118).
    using hydrogeology_aquire_backend.Features.Shared;

    public class GeneralInfo
    {
        public string Id { get; set; } = string.Empty;
        public string ProjectId { get; set; } = string.Empty;
        public string DrillHoleId { get; set; } = string.Empty;
        public string? ClientId { get; set; }
        public string? SubContractorId { get; set; }
        public string? HydrogeologistId { get; set; }
        public string? SupervisorId { get; set; }
        public string? RigId { get; set; }
        public decimal? FinalDepthInstruction { get; set; }
        public string? DiameterId { get; set; }
        public bool? IsCoring { get; set; }
        /* Whether the hole is reamed. Gates the two fields below it. */
        public bool? IsReaming { get; set; }
        public decimal? TopCoringDepth { get; set; }
        public decimal? BottomCoringDepth { get; set; }                
        public decimal? ReamingDepthInstruction { get; set; }
        public string? ReamingDiameterId { get; set; }
        public decimal? NominalDiameterUpperCasing { get; set; }
        public bool? IsCrossoverReducer { get; set; }
        public decimal? NominalDiameterLowerCasing { get; set; }
        public short? NumberOfCentraliser { get; set; }
        public string? ThreadType { get; set; }
        public string? ScreenMaterialId { get; set; }
        public decimal? ScreenSlot { get; set; }
        public string? ClayPlugType { get; set; }
        public string? GravelSizeId { get; set; }
        public string? UpperCasingSupplierId { get; set; }
        public string? CrossoverSupplierId { get; set; }
        public string? LowerCasingSupplierId { get; set; }
        public string? CentraliserSupplierId { get; set; }
        public string? ScreenSupplierId { get; set; }
        public string? BottomCapSupplierId { get; set; }
        public string? HeadCapSupplierId { get; set; }
        public string? ClaySupplierId { get; set; }
        public string? GravelSupplierId { get; set; }
        public string? CemenetSupplierId { get; set; }
        public string? GelCementSupplierId { get; set; }

        public virtual DrillHole? DrillHole { get; set; }        
    }
}
