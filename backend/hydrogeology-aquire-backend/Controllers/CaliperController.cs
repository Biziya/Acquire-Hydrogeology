using hydrogeology_aquire_backend.Models;
using hydrogeology_aquire_backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>
    /// Caliper log for a drill hole: the readings imported from a LAS file and
    /// the parameters the borehole volumes are computed from.
    /// <para>
    /// The per-step, cumulative and total volumes are not returned. All of them
    /// are derived from the readings, and the Caliper page already computes
    /// them, so returning them as well would create a second copy of the truth
    /// that could drift.
    /// </para>
    /// </summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class CaliperController : ControllerBase
    {
        private readonly CaliperService _service;

        public CaliperController(CaliperService caliperService)
        {
            _service = caliperService;
        }

        /// <summary>Returns the caliper log for a drill hole.</summary>
        /// <param name="drillHoleId">Id of the drill hole.</param>
        /// <response code="200">The log, with readings ordered by depth.</response>
        /// <response code="404">
        /// The hole has no caliper log yet. The UI treats this as "offer to
        /// import a LAS" rather than as an error.
        /// </response>
        [HttpGet("{drillHoleId}")]
        [ProducesResponseType(typeof(CaliperLog), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetCaliperLogByDrillholeId(
            string drillHoleId,
            CancellationToken cancellationToken)
        {
            var caliperLog = await _service
                .GetCaliperLogByDrillholeIdAsync(drillHoleId, cancellationToken);

            return caliperLog is null ? NotFound() : Ok(caliperLog);
        }

        /// <summary>
        /// Creates or replaces the caliper log for a drill hole. The readings
        /// in the payload replace the stored set wholesale, which is what a
        /// re-import of the same hole does.
        /// </summary>
        /// <response code="200">The saved log, re-read from the database.</response>
        /// <response code="400">DrillHoleId was missing, or a reading had no depth.</response>
        [HttpPut]
        [ProducesResponseType(typeof(CaliperLog), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateCaliperLog(
            [FromBody] CaliperLog caliperLog,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(caliperLog.DrillHoleId))
                return Problem("DrillHoleId is required.", statusCode: StatusCodes.Status400BadRequest);

            /*
             * Depth is NOT NULL on the table and is half the clustered key, so
             * a negative or missing one fails at the database with a CHECK
             * violation that names no row. Caught here instead, where the
             * message can say which depth was at fault.
             */
            var badDepth = (caliperLog.Readings ?? new List<CaliperReading>())
                .FirstOrDefault(reading => reading.Depth < 0);

            if (badDepth is not null)
                return Problem(
                    $"Reading depths cannot be negative (found {badDepth.Depth}).",
                    statusCode: StatusCodes.Status400BadRequest);

            var saved = await _service.SaveCaliperLogAsync(caliperLog, cancellationToken);

            return Ok(saved);
        }

        /// <summary>
        /// Removes the caliper log for a drill hole and its readings.
        /// </summary>
        /// <response code="204">Deleted.</response>
        /// <response code="404">The hole had no caliper log.</response>
        [HttpDelete("{drillHoleId}")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> DeleteCaliperLog(
            string drillHoleId,
            CancellationToken cancellationToken)
        {
            var deleted = await _service
                .DeleteCaliperLogByDrillholeIdAsync(drillHoleId, cancellationToken);

            return deleted ? NoContent() : NotFound();
        }
    }
}
