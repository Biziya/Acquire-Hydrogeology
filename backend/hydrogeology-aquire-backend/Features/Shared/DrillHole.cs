namespace hydrogeology_aquire_backend.Features.Shared
{
    /// <summary>
    /// A drill hole as ACQMN01.dbo.DataExplorer_Collar reports it.
    /// Read only: nothing in this application writes a hole.
    /// </summary>
    public class DrillHole
    {
        public string HoleId { get; set; } = string.Empty;
        public string ProjectId { get; set; } = string.Empty;

        public string? Prospect { get; set; }
        public string? Tenement { get; set; }
        public double? MaxDepth { get; set; }

        /* Free text in acQuire, not dates. Parse defensively. */
        public string? StartDate { get; set; }
        public string? EndDate { get; set; }

        public string Grid { get; set; } = string.Empty;
        public string CoordinateSet { get; set; } = string.Empty;

        public double? X { get; set; }
        public double? Y { get; set; }
        public double? Z { get; set; }

        /* The hole's type and what it is for. Free text, not lookups. */
        public string? HolePurpose { get; set; }
        public string? SubPurpose { get; set; }
        public string? HoleStatus { get; set; }
    }
}