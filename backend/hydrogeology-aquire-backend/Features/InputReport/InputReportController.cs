using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Features.InputReport
{
    /// <summary>
    /// Input report for a drill hole: depths read off the logging run, the
    /// drilling summary, development runs, extra work requested by the
    /// customer, and the invoice criteria.
    /// </summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class InputReportController : ControllerBase
    {
        private readonly IInputReportRepository _repository;

        public InputReportController(IInputReportRepository repository)
        {
            _repository = repository;
        }

        /// <summary>Returns the input report for a drill hole.</summary>
        /// <param name="drillHoleId">Id of the drill hole.</param>
        /// <response code="200">The report, with its development runs and additional work.</response>
        /// <response code="404">The hole has no input report yet.</response>
        [HttpGet("{drillHoleId}")]
        [ProducesResponseType(typeof(InputReport), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetInputReportByDrillholeId(
            string drillHoleId,
            CancellationToken cancellationToken)
        {
            var inputReport = await _repository
                .GetInputReportByDrillHoleIdAsync(drillHoleId, cancellationToken);

            return inputReport is null ? NotFound() : Ok(inputReport);
        }

        /// <summary>
        /// Creates or replaces the input report for a drill hole. The
        /// development runs and additional work in the payload replace the
        /// stored sets wholesale, so rows left out are deleted.
        /// </summary>
        /// <response code="200">The saved report, re-read from the database.</response>
        /// <response code="400">DrillHoleId was missing.</response>
        [HttpPut]
        [ProducesResponseType(typeof(InputReport), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateInputReport(
            [FromBody] InputReport inputReport,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(inputReport.DrillHoleId))
                return Problem("DrillHoleId is required.", statusCode: StatusCodes.Status400BadRequest);

            var saved = await _repository.SaveInputReportAsync(inputReport, cancellationToken);

            return Ok(saved);
        }
    }
}
