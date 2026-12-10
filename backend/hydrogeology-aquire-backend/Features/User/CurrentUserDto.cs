namespace hydrogeology_aquire_backend.Features.User
{
    /// <summary>
    /// Response of GET /api/User/Me. Display only: the frontend shows it,
    /// but nothing here grants access to anything.
    /// </summary>
    public class CurrentUserDto
    {
        /// <summary>The Windows domain, e.g. "CORP".</summary>
        public string Domain { get; set; } = string.Empty;

        /// <summary>The full account name as Windows reports it, e.g. "CORP\\a.purev".</summary>
        public string Username { get; set; } = string.Empty;

        public string? DisplayName { get; set; }

        public string Role { get; set; } = string.Empty;

        public List<string> Permissions { get; set; } = new();

        public string AuthMethod { get; set; } = string.Empty;

        /// <summary>When this request's identity was checked, UTC.</summary>
        public DateTime VerifiedAt { get; set; }
    }
}
