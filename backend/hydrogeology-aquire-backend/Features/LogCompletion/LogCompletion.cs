namespace hydrogeology_aquire_backend.Features.LogCompletion
{
    /// <summary>
    /// Completion log for a drill hole: the injection rod tally and the timed
    /// phase log that the completion and final reports are derived from.
    /// One log per hole.
    /// </summary>
    public class LogCompletion
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string DrillHoleId { get; set; } = string.Empty;

        /// <summary>Start date and time shown in the sheet header.</summary>
        public DateTime? StartDateTime { get; set; }

        /// <summary>End date and time of the overall completion log.</summary>
        public DateTime? EndDateTime { get; set; }

        public List<LogCompletionRod> Rods { get; set; } = new();

        public List<LogCompletionEntry> Entries { get; set; } = new();
    }

    /// <summary>
    /// One injection rod. The running total down the column is derived from
    /// the sequence, never stored.
    /// </summary>
    public class LogCompletionRod
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string LogCompletionId { get; set; } = string.Empty;

        public int Sequence { get; set; }

        public decimal Length { get; set; }
    }

    /// <summary>
    /// One row of the phase log.
    /// <para>
    /// There is deliberately no end time. On the sheet the "To" column reads
    /// =F(next row), so a row ends when the next one begins; storing both
    /// would let them contradict each other. Duration is derived on read.
    /// </para>
    /// </summary>
    public class LogCompletionEntry
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string LogCompletionId { get; set; } = string.Empty;

        public int Sequence { get; set; }

        public DateTime? FromDateTime { get; set; }

        /// <summary>Depth of the filling column before this row, from ground.</summary>
        public decimal? DepthBottom { get; set; }

        /// <summary>Depth of the filling column after this row, from ground.</summary>
        public decimal? DepthTop { get; set; }

        public string? PhaseId { get; set; }

        public decimal? Bags { get; set; }

        /// <summary>
        /// Normally Bags multiplied by the phase's KgPerBag, but stored rather
        /// than computed: the sheet has rows that override the multiplier by
        /// hand, and part bags happen.
        /// </summary>
        public decimal? WeightKg { get; set; }

        public string Comment { get; set; } = string.Empty;
    }
}
