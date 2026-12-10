namespace hydrogeology_aquire_backend.Infrastructure
{
    /// <summary>
    /// The "AccessControl" configuration section: who gets which role, and
    /// what each role may do. All lookups are case-insensitive.
    /// </summary>
    /// <example>
    /// "AccessControl": {
    ///   "Roles":  { "Editor": [ "Overview", "WellPassport.Edit" ] },
    ///   "Users":  { "DOMAIN\\some.user": "Editor" },
    ///   "Groups": { "DOMAIN\\Some-Group": "Editor" }
    /// }
    /// </example>
    public class AccessControlOptions
    {
        public const string SectionName = "AccessControl";

        /// <summary>Role name to the permissions it carries.</summary>
        public Dictionary<string, List<string>> Roles { get; set; } = new();

        /// <summary>"DOMAIN\user" to role name. Checked before groups.</summary>
        public Dictionary<string, string> Users { get; set; } = new();

        /// <summary>"DOMAIN\Group" to role name. The first match, in this order, wins.</summary>
        public Dictionary<string, string> Groups { get; set; } = new();
    }
}
