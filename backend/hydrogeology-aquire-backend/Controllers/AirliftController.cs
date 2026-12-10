using hydrogeology_aquire_backend.Models;
using hydrogeology_aquire_backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>
    /// Airlift development sheet for a drill hole: conditions before and after
    /// development, the timed start/stop rows worked through on the rig, and
    /// the handover measurements taken at the end.
    /// </summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class AirliftController : ControllerBase
    {
        private readonly AirliftService _service;

        public AirliftController(AirliftService airliftService)
        {
            _service = airliftService;
        }

        /// <summary>List all sessions for a drillhole, newest date first.</summary>
        [HttpGet("{drillHoleId}")]
        [ProducesResponseType(typeof(IReadOnlyList<AirliftReportSummary>), StatusCodes.Status200OK)]
        public async Task<IActionResult> ListAirliftReportsByDrillHoleId(
            string drillHoleId, CancellationToken cancellationToken)
        {
            return Ok(await _service.ListAirliftReportsByDrillHoleIdAsync(drillHoleId, cancellationToken));
        }

        /// <summary>Return one specific session (not another session for the same hole).</summary>
        [HttpGet("{reportId}")]
        [ProducesResponseType(typeof(AirliftReport), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetAirliftReportById(
            string reportId, CancellationToken cancellationToken)
        {
            var report = await _service.GetAirliftReportByIdAsync(reportId, cancellationToken);
            return report is null ? NotFound() : Ok(report);
        }

        /// <summary>Delete one Airlift session and its steps; Input Report is unaffected.</summary>
        [HttpDelete("{drillHoleId}/{reportId}")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> DeleteAirliftReport(
            string drillHoleId, string reportId, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(drillHoleId) || string.IsNullOrWhiteSpace(reportId))
                return BadRequest();

            var deleted = await _service.DeleteAirliftReportAsync(reportId, drillHoleId, cancellationToken);
            return deleted ? NoContent() : NotFound();
        }

        /// <summary>Returns the latest airlift development session for a drill hole (legacy).</summary>
        /// <param name="drillHoleId">Id of the drill hole.</param>
        /// <response code="200">The sheet, with its steps ordered by sequence.</response>
        /// <response code="404">
        /// The hole has no sheet yet. The UI treats this as "offer to start a
        /// new one" rather than as an error.
        /// </response>
        [HttpGet("{drillHoleId}")]
        [ProducesResponseType(typeof(AirliftReport), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetAirliftReportByDrillholeId(
            string drillHoleId,
            CancellationToken cancellationToken)
        {
            var report = await _service
                .GetAirliftReportByDrillholeIdAsync(drillHoleId, cancellationToken);

            return report is null ? NotFound() : Ok(report);
        }

        /// <summary>
        /// Creates a new session or updates the session with the supplied Id. The steps in
        /// the payload replace the stored set wholesale, so ones left out are
        /// deleted.
        /// </summary>
        /// <response code="200">The saved sheet, re-read from the database.</response>
        /// <response code="400">DrillHoleId was missing.</response>
        [HttpPut]
        [ProducesResponseType(typeof(AirliftReport), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateAirliftReport(
            [FromBody] AirliftReport airliftReport,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(airliftReport.DrillHoleId))
                return Problem("DrillHoleId is required.", statusCode: StatusCodes.Status400BadRequest);

            // Avoid accepting the same Id with a different DrillHoleId.
            // Repository raises an argument error before writing any rows.
            AirliftReport saved;
            try
            {
                saved = await _service.SaveAirliftReportAsync(airliftReport, cancellationToken);
            }
            catch (ArgumentException exception)
            {
                return Problem(exception.Message, statusCode: StatusCodes.Status400BadRequest);
            }

            return Ok(saved);
        }
    }
}
