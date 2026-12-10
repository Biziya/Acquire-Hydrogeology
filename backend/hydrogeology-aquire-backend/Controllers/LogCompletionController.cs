using hydrogeology_aquire_backend.Models;
using hydrogeology_aquire_backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>
    /// Completion log for a drill hole: the injection rod tally and the timed
    /// phase log. The completion and final report pages are derived entirely
    /// from this plus the tubing and completion instructions, so there are no
    /// endpoints for those two reports.
    /// </summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class LogCompletionController : ControllerBase
    {
        private readonly LogCompletionService _service;

        public LogCompletionController(LogCompletionService logCompletionService)
        {
            _service = logCompletionService;
        }

        /// <summary>Returns the completion log for a drill hole.</summary>
        /// <param name="drillHoleId">Id of the drill hole.</param>
        /// <response code="200">The log, with rods and entries ordered by sequence.</response>
        /// <response code="404">
        /// The hole has no log yet. The UI treats this as "offer to start one"
        /// rather than as an error.
        /// </response>
        [HttpGet("{drillHoleId}")]
        [ProducesResponseType(typeof(LogCompletion), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetLogCompletionByDrillholeId(
            string drillHoleId,
            CancellationToken cancellationToken)
        {
            var logCompletion = await _service
                .GetLogCompletionByDrillholeIdAsync(drillHoleId, cancellationToken);

            return logCompletion is null ? NotFound() : Ok(logCompletion);
        }

        /// <summary>
        /// Creates or replaces the completion log for a drill hole. The rods
        /// and entries in the payload replace the stored sets wholesale, and
        /// both are renumbered by their position: each entry ends when the next
        /// begins, so order is load-bearing.
        /// </summary>
        /// <response code="200">The saved log, re-read from the database.</response>
        /// <response code="400">DrillHoleId was missing.</response>
        [HttpPut]
        [ProducesResponseType(typeof(LogCompletion), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateLogCompletion(
            [FromBody] LogCompletion logCompletion,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(logCompletion.DrillHoleId))
                return Problem("DrillHoleId is required.", statusCode: StatusCodes.Status400BadRequest);

            var saved = await _service.SaveLogCompletionAsync(logCompletion, cancellationToken);

            return Ok(saved);
        }
    }
}
