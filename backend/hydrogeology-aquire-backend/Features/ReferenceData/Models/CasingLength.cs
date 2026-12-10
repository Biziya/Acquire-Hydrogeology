namespace hydrogeology_aquire_backend.Features.ReferenceData.Models
{
    /// <summary>
    /// A joint length as one supplier makes it, from
    /// HG_REF_CasingLength.
    /// <para>
    /// Suppliers differ: Stuewa casing is 5.70 m where KNK's is 5.73.
    /// The client used to hold one hardcoded list mixing the two, so
    /// a hole cased by one supplier could only be given the other's
    /// length.
    /// </para>
    /// </summary>
    public class CasingLength
    {
        public string Id { get; set; } = string.Empty;

        /// <summary>
        /// Supplier name as written, not a foreign key - the column is
        /// free text. Matched against HG_REF_Supplier.Name by the
        /// client.
        /// </summary>
        public string Supplier { get; set; } = string.Empty;

        public decimal? LengthM { get; set; }

        /// <summary>"casing", "screen", "headCap", "bottomCap" or legacy "cap".</summary>
        public string? Kind { get; set; }

        public int? SortOrder { get; set; }
    }
}
