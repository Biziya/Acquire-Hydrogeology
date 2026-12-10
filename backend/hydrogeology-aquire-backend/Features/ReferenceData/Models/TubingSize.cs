namespace hydrogeology_aquire_backend.Features.ReferenceData.Models
{
    /// <summary>
    /// A row of 99_Reference_Tables B28:D33 — the nominal size a user
    /// picks, and the real diameters behind it.
    /// </summary>
    public class TubingSize
    {
        public string Id { get; set; } = string.Empty;

        /// <summary>What General Info stores, e.g. 100.</summary>
        public decimal NominalDn { get; set; }

        public decimal? InsideMm { get; set; }

        /// <summary>What the volumes are computed from, e.g. 113.</summary>
        public decimal? OutsideMm { get; set; }

        public int SortOrder { get; set; }
    }
}
