namespace hydrogeology_aquire_backend.Features.ReferenceData.Models
{
    /// <summary>
    /// A step of the completion sequence, e.g. "Gravel" or "Logging Phase 1".
    /// <para>
    /// Reference data rather than an enum: the phase drives every total on the
    /// completion and final report pages, so the business has to be able to
    /// extend the vocabulary without a redeploy.
    /// </para>
    /// </summary>
    public class CompletionPhase
    {
        public string Id { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;

        /// <summary>
        /// How the reports aggregate this phase: Filling, Curing, Standby,
        /// Geophysic or Operation.
        /// </summary>
        public string Category { get; set; } = string.Empty;

        /// <summary>
        /// Bag weight for Filling phases, null otherwise. Weight = Bags * this.
        /// </summary>
        public decimal? KgPerBag { get; set; }

        public int SortOrder { get; set; }
    }
}
