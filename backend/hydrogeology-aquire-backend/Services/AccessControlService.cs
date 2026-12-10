using System.Security.Claims;
using System.Security.Principal;
using hydrogeology_aquire_backend.Infrastructure;
using Microsoft.Extensions.Options;

namespace hydrogeology_aquire_backend.Services
{
    /// <summary>
    /// Resolves a signed-in user's role and permissions from the
    /// "AccessControl" configuration section.
    /// </summary>
    public class AccessControlService
    {
        /// <summary>The role given to anyone the configuration does not mention.</summary>
        public const string NoRole = "None";

        private readonly IOptionsMonitor<AccessControlOptions> _options;
        private readonly ILogger<AccessControlService> _logger;

        public AccessControlService(IOptionsMonitor<AccessControlOptions> options, ILogger<AccessControlService> logger)
        {
            _options = options;
            _logger = logger;
        }

        public (string Role, List<string> Permissions) Resolve(ClaimsPrincipal principal)
        {
            var options = _options.CurrentValue;
            var username = principal.Identity?.Name ?? string.Empty;

            var role = Lookup(options.Users, username)
                ?? GroupNames(principal)
                    .Select(group => Lookup(options.Groups, group))
                    .FirstOrDefault(match => match is not null)
                ?? NoRole;

            var permissions = options.Roles
                .FirstOrDefault(entry => string.Equals(entry.Key, role, StringComparison.OrdinalIgnoreCase))
                .Value ?? new List<string>();

            // Debug only: who got which role, never the permission list.
            _logger.LogDebug("Resolved role {Role} for {Username}", role, username);

            return (role, permissions.ToList());
        }

        private static string? Lookup(Dictionary<string, string> map, string key) =>
            map.FirstOrDefault(entry => string.Equals(entry.Key, key, StringComparison.OrdinalIgnoreCase)).Value;

        /// <summary>
        /// The user's group names: Windows groups as "DOMAIN\Group", plus any
        /// role claims another authentication scheme put on the principal.
        /// </summary>
        private IEnumerable<string> GroupNames(ClaimsPrincipal principal)
        {
            foreach (var claim in principal.FindAll(ClaimTypes.Role))
            {
                yield return claim.Value;
            }

            if (!OperatingSystem.IsWindows() || principal.Identity is not WindowsIdentity windows || windows.Groups is null)
            {
                yield break;
            }

            foreach (var sid in windows.Groups)
            {
                string? name = null;
                try
                {
                    name = sid.Translate(typeof(NTAccount)).Value;
                }
                catch (IdentityNotMappedException)
                {
                    // A group with no readable name cannot be in the config.
                }
                catch (SystemException exception)
                {
                    _logger.LogDebug(exception, "Could not translate a group SID");
                }

                if (name is not null) yield return name;
            }
        }
    }
}
