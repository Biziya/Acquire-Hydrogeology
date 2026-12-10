using hydrogeology_aquire_backend.Features.Shared;

﻿namespace hydrogeology_aquire_backend.Features.TubingInstruction
{
    public class TubingInstructionResponseDto
    {
        public string ProjectNo { get; set; } = string.Empty;

        public string CoordX { get; set; } = string.Empty;
        public string CoordY { get; set; } = string.Empty;
        public string CoordZ { get; set; } = string.Empty;
        public string WellNo { get; set; } = string.Empty;
        public string SubContractor { get; set; } = string.Empty;
        public TubingInstructionTopInfo TopInfo { get; set; } = new();
        public TubingDiagramState Diagram { get; set; } = new();
        public List<TubingInterval> Intervals { get; set; } = new();
        public DateTime? CreatedDate { get; set; }
        public string Hydrogeologist { get; set; } = string.Empty;
        public string Supervisor { get; set; } = string.Empty;

    }
}
