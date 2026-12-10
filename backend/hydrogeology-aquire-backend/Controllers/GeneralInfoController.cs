using hydrogeology_aquire_backend.Models;
using hydrogeology_aquire_backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>
    /// The general info sheet for a drill hole: the parties involved and the
    /// drilling, reaming, casing and supplier instructions. One sheet per hole.
    /// </summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class GeneralInfoController : ControllerBase
    {
        private readonly GeneralInfoService _generalInfoService;

        public GeneralInfoController(GeneralInfoService generalInfoService)
        {
            _generalInfoService = generalInfoService;
        }

        /// <summary>Returns the general info recorded against a drill hole.</summary>
        /// <param name="holeId">Id of the drill hole.</param>
        /// <response code="200">The sheet for the hole.</response>
        /// <response code="404">The hole has no general info recorded yet.</response>
        [HttpGet("{holeId}")]
        [ProducesResponseType(typeof(GeneralInfo), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetGeneralInfo(
            string holeId,
            CancellationToken cancellationToken)
        {
            var generalInfo = await _generalInfoService.GetGeneralInfo(holeId, cancellationToken);

            return generalInfo is null ? NotFound() : Ok(generalInfo);
        }

        /// <summary>
        /// Creates or replaces the general info for a drill hole. Keyed on
        /// DrillHoleId, so saving twice updates rather than duplicating.
        /// </summary>
        /// <response code="200">The saved sheet, re-read from the database.</response>
        /// <response code="400">DrillHoleId was missing.</response>
        [HttpPost]
        [ProducesResponseType(typeof(GeneralInfo), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> SaveGeneralInfo(
            [FromBody] GeneralInfo generalInfo,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(generalInfo.DrillHoleId))
                return Problem("DrillHoleId is required.", statusCode: StatusCodes.Status400BadRequest);

            var saved = await _generalInfoService.SaveGeneralInfoAsync(generalInfo, cancellationToken);

            return Ok(saved);
        }
    }
}
