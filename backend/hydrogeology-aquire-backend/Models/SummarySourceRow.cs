namespace hydrogeology_aquire_backend.Models
{
    /// <summary>
    /// The six recorded sheets belonging to a single hole. The frontend uses
    /// the same well-tested buildSummaryRow() as the normal Summary page;
    /// duplicating those derived volume/material calculations in C# would
    /// make the on-screen table and column filters disagree.
    /// </summary>
    public sealed class SummarySourceRow
    {
        public string HoleId { get; set; } = string.Empty;
        public GeneralInfo? GeneralInfo { get; set; }
        public TubingInstruction? Tubing { get; set; }
        public CompletionInstruction? Completion { get; set; }
        public InputReport? InputReport { get; set; }
        public LogCompletion? LogCompletion { get; set; }
        public CaliperLog? Caliper { get; set; }
    }
}
