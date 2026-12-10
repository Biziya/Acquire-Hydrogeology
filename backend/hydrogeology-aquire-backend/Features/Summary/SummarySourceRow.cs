namespace hydrogeology_aquire_backend.Features.Summary
{
    // Imported inside the namespace: at file level a sibling feature
    // namespace of the same name would hide these types (CS0118).
    using hydrogeology_aquire_backend.Features.Caliper;
    using hydrogeology_aquire_backend.Features.CompletionInstruction;
    using hydrogeology_aquire_backend.Features.GeneralInfo;
    using hydrogeology_aquire_backend.Features.InputReport;
    using hydrogeology_aquire_backend.Features.LogCompletion;
    using hydrogeology_aquire_backend.Features.TubingInstruction;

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
