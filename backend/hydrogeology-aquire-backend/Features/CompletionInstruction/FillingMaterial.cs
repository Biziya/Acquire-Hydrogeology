namespace hydrogeology_aquire_backend.Features.CompletionInstruction
{
    public class FillingMaterial
    {
        public string Id { get; set; } = string.Empty;

        /// <summary>
        /// Owning completion instruction. Added so the collection can be
        /// loaded from and persisted to dbo.HG_FillingMaterial.
        /// </summary>
        public string CompletionInstructionId { get; set; } = string.Empty;

        public string MaterialType { get; set; } = string.Empty;

        /// <summary>
        /// Nullable even though the column is NOT NULL: the editor sends null
        /// for a depth box the user has not filled in yet, and binding that to
        /// a non-nullable decimal made the whole request fail to deserialise.
        /// The repository coalesces to 0 on the way in.
        /// </summary>
        public decimal? FromDepth { get; set; }
        public decimal? ToDepth { get; set; }

        public string NameMn { get; set; } = string.Empty;
        public string NameEn { get; set; } = string.Empty;
    }
}
