namespace hydrogeology_aquire_backend.Features.Shared
{
    /// <summary>
    /// One casing / screen segment of a tubing string. Keyed by drill hole
    /// rather than by instruction: the same set of intervals is surfaced under
    /// both <see cref="TubingInstruction"/> and <see cref="CompletionInstruction"/>.
    /// </summary>
    public class TubingInterval
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string DrillHoleId { get; set; } = string.Empty;

        public decimal Length { get; set; }
        public decimal? Diameter { get; set; }
        public decimal? TotalLength { get; set; }

        /// <summary>
        /// Id of the <see cref="ReferenceData.Models.CasingEquipment"/> fitted over this interval.
        /// Stored in the TubeType column, which holds an equipment id rather
        /// than free text; the repositories alias it on the way in and out.
        /// </summary>
        public string? TubeTypeId { get; set; }

        public bool? HasCentralizer { get; set; }

        /// <summary>
        /// User-selected location of the centralizer on this one tube;
        /// null means no position was specified (including legacy records).
        /// Allowed values: lower, middle, upper.
        /// </summary>
        public string? CentralizerPosition { get; set; }
        public int? Sequence { get; set; }

        public virtual DrillHole? DrillHole { get; set; }
    }
}
