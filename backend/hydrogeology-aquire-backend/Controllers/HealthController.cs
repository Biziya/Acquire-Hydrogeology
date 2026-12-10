using System.Reflection;
using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using hydrogeology_aquire_backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>Whether the API is up. Polled by the frontend's status footer.</summary>
    [ApiController]
    [Route("api/[controller]")]
    [Produces("application/json")]
    [AllowAnonymous]
    public class HealthController : ControllerBase
    {
        private static readonly TimeSpan DatabaseTimeout = TimeSpan.FromSeconds(2);

        /// <summary>The API's version, without any "+commit" build suffix.</summary>
        private static readonly string ApiVersion =
            (typeof(HealthController).Assembly
                .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion
                ?? typeof(HealthController).Assembly.GetName().Version?.ToString()
                ?? "unknown")
            .Split('+')[0];

        private readonly ISqlConnectionFactory _connectionFactory;
        private readonly ILogger<HealthController> _logger;

        public HealthController(ISqlConnectionFactory connectionFactory, ILogger<HealthController> logger)
        {
            _connectionFactory = connectionFactory;
            _logger = logger;
        }

        /// <summary>
        /// Always 200 while the API runs. Status is "degraded" when a quick
        /// database ping fails or takes longer than two seconds.
        /// </summary>
        /// <response code="200">The API is up.</response>
        [HttpGet]
        [ProducesResponseType(typeof(HealthDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> Get(CancellationToken cancellationToken)
        {
            Response.Headers.CacheControl = "no-store";

            var status = "ok";

            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(DatabaseTimeout);

            try
            {
                using var connection = await _connectionFactory.CreateOpenConnectionAsync(timeout.Token);
                await connection.ExecuteScalarAsync<int>(
                    new CommandDefinition("SELECT 1", cancellationToken: timeout.Token));
            }
            catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
            {
                status = "degraded";
                // The type and message only: never the connection string.
                _logger.LogWarning("Health check: database unreachable ({ErrorType}: {ErrorMessage})",
                    exception.GetType().Name, exception.Message);
            }

            return Ok(new HealthDto
            {
                Status = status,
                ServerTime = DateTime.UtcNow,
                ApiVersion = ApiVersion,
            });
        }
    }
}
