namespace hydrogeology_aquire_backend.Features.Airlift
{
    /// <summary>One saved development session; multiple sessions may belong to the same hole.</summary>
    public class AirliftReportSummary
    {
        public string Id { get; set; } = string.Empty;
        public string DrillHoleId { get; set; } = string.Empty;
        public string HeaderDate { get; set; } = string.Empty;
        public DateTime CreatedDate { get; set; }
        public DateTime? ModifiedDate { get; set; }
    }
}
