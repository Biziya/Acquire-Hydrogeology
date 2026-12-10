namespace hydrogeology_aquire_backend.Features.Caliper
{
    /// <summary>
    /// Caliper log for a drill hole: the readings imported from a LAS file
    /// plus the parameters the borehole volumes are computed from. One log
    /// per hole.
    /// <para>
    /// The per-step and cumulative volumes are deliberately absent. Both are
    /// computed from <see cref="CaliperReading.Depth"/> and
    /// <see cref="CaliperReading.Caliper"/>, and every total on the page is a
    /// sum over them, so storing them would create a second copy of the truth
    /// that could drift. They are derived on read, the same way the completion
    /// and final reports are derived rather than stored.
    /// </para>
    /// </summary>
    public class CaliperLog
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string DrillHoleId { get; set; } = string.Empty;

        /// <summary>
        /// Provenance of the import, so a reviewer can tell which file
        /// produced these numbers without having to find the LAS again.
        /// </summary>
        public string? FileName { get; set; }

        public string? WellName { get; set; }

        public string? Company { get; set; }

        public string? Field { get; set; }

        /// <summary>
        /// The LAS header's own date, kept as written rather than parsed.
        /// Formats vary between logging contractors and a bad parse would
        /// lose the value outright.
        /// </summary>
        public string? LasDate { get; set; }

        /// <summary>
        /// Which curve the caliper was read from, e.g. "CAL" or "CALI". A LAS
        /// may carry several.
        /// </summary>
        public string? CaliperCurve { get; set; }

        /// <summary>
        /// The null marker declared in the LAS, normally -999.25. Stored
        /// because it is what <see cref="CaliperReading.IsFilled"/> was
        /// decided against.
        /// </summary>
        public decimal? NullValue { get; set; }

        /// <summary>Bit or reaming diameter in mm, for the theoretical volume.</summary>
        public decimal? BitDiameterMm { get; set; }

        /// <summary>Final depth in m, for the theoretical volume.</summary>
        public decimal? FinalDepthM { get; set; }

        /// <summary>Total casing volume in litres, subtracted for the annular volume.</summary>
        public decimal? CasingVolumeL { get; set; }

        public DateTime? ImportedDate { get; set; }

        /// <summary>Readings in depth order, shallowest first.</summary>
        public List<CaliperReading> Readings { get; set; } = new();
    }

    /// <summary>
    /// One depth step of the caliper log.
    /// <para>
    /// There is no sequence column. Readings are ordered by depth, which is
    /// also how the table is clustered, so a separate ordinal could only ever
    /// disagree with the depths it was meant to describe.
    /// </para>
    /// </summary>
    public class CaliperReading
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string CaliperLogId { get; set; } = string.Empty;

        /// <summary>Metres below ground.</summary>
        public decimal Depth { get; set; }

        /// <summary>Millimetres. Null is a gap the app has not filled.</summary>
        public decimal? Caliper { get; set; }

        /// <summary>
        /// The value as it came out of the LAS, before any edit. "Reset to
        /// imported" restores from this, which is what lets the reset survive
        /// a reload rather than working only until the page is left.
        /// </summary>
        public decimal? ImportedCaliper { get; set; }

        /// <summary>The LAS held the null marker here and the app supplied a value.</summary>
        public bool IsFilled { get; set; }

        /// <summary>A person changed the imported value.</summary>
        public bool IsEdited { get; set; }

        /// <summary>
        /// The synthetic first row, which carries no measurement of its own
        /// and exists only to give the first real step a previous depth.
        /// </summary>
        public bool IsSeed { get; set; }
    }
}
