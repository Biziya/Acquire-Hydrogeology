namespace hydrogeology_aquire_backend.Features.ReferenceData.Models
{
    /// <summary>
    /// A bit or reaming size, from HG_DrillingDiameter.
    /// <para>
    /// This is the table HG_GeneralInfo.DiameterId and
    /// ReamingDiameterId point at, so it is the one the dropdowns must
    /// be built from.
    /// </para>
    /// </summary>
    public class DrillingDiameter
    {
        public string Id { get; set; } = string.Empty;

        /// <summary>Imperial label as drillers say it, e.g. "8 1/2".</summary>
        public string Diameter { get; set; } = string.Empty;

        /// <summary>
        /// The same size in millimetres.
        /// <para>
        /// Null on a row that stands for no size at all. Sent so the
        /// client need not parse "8 1/2" to get a number out of it.
        /// </para>
        /// </summary>
        public decimal? DiameterMm { get; set; }

        /// <summary>Volume one metre of that bore holds.</summary>
        public decimal? LitresPerMetre { get; set; }

        /// <summary>
        /// Which dropdown the size belongs in: "drilling", "reaming"
        /// or "both".
        /// <para>
        /// Without this both dropdowns showed the same list, so the
        /// reaming sizes were unreachable and a drilling-only bit was
        /// offered as a reaming size.
        /// </para>
        /// </summary>
        public string? Usage { get; set; }
    }
}
