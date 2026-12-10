namespace hydrogeology_aquire_backend.Features.Health
{
    /// <summary>Response of GET /api/Health.</summary>
    public class HealthDto
    {
        /// <summary>"ok", or "degraded" when the database check failed.</summary>
        public string Status { get; set; } = "ok";

        /// <summary>Server time, UTC.</summary>
        public DateTime ServerTime { get; set; }

        public string ApiVersion { get; set; } = string.Empty;
    }
}
