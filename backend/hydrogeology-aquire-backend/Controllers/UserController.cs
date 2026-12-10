using System.Security.Claims;
using hydrogeology_aquire_backend.Models;
using hydrogeology_aquire_backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>The signed-in user, as the server sees them.</summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    [Authorize]
    public class UserController : ControllerBase
    {
        private static readonly HashSet<string> WindowsAuthTypes =
            new(StringComparer.OrdinalIgnoreCase) { "Negotiate", "NTLM", "Kerberos" };

        private readonly AccessControlService _accessControl;

        public UserController(AccessControlService accessControl)
        {
            _accessControl = accessControl;
        }

        /// <summary>
        /// Who the caller is, checked on this request. Identity comes only
        /// from the authenticated principal, never from the request. Role
        /// and permissions come from the "AccessControl" configuration.
        /// Display only: endpoints must enforce their own permissions.
        /// </summary>
        /// <response code="200">The caller's identity.</response>
        /// <response code="401">The identity could not be verified.</response>
        [HttpGet]
        [ProducesResponseType(typeof(CurrentUserDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public IActionResult Me()
        {
            Response.Headers.CacheControl = "no-store";

            var identity = User.Identity;
            var username = identity?.Name;
            if (identity is null || !identity.IsAuthenticated || string.IsNullOrEmpty(username))
            {
                return Unauthorized();
            }

            var slash = username.IndexOf('\\');
            var domain = slash > 0 ? username[..slash] : string.Empty;
            var account = slash >= 0 ? username[(slash + 1)..] : username;

            // A friendlier name only when the identity carries one beyond the account name.
            var givenName = User.FindFirst(ClaimTypes.GivenName)?.Value;
            var displayName = !string.IsNullOrWhiteSpace(givenName) ? givenName : account;

            var (role, permissions) = _accessControl.Resolve(User);

            var authType = identity.AuthenticationType ?? string.Empty;

            return Ok(new CurrentUserDto
            {
                Domain = domain,
                Username = username,
                DisplayName = displayName,
                Role = role,
                Permissions = permissions,
                AuthMethod = WindowsAuthTypes.Contains(authType) ? "Windows Authentication" : authType,
                VerifiedAt = DateTime.UtcNow,
            });
        }
    }
}
