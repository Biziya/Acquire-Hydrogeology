using hydrogeology_aquire_backend.Models;
using hydrogeology_aquire_backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>
    /// Tubing instruction for a drill hole: the casing/screen string to run,
    /// its diameters and depths, and the individual intervals making it up.
    /// </summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class TubingInstructionController : ControllerBase
    {
        private readonly TubingInstructionService _service;

        public TubingInstructionController(TubingInstructionService tubingInstructionService)
        {
            _service = tubingInstructionService;
        }

        /// <summary>Returns the tubing instruction for every drill hole.</summary>
        /// <response code="200">All instructions, each with its intervals.</response>
        [HttpGet]
        [ProducesResponseType(typeof(List<TubingInstruction>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetTubingInstructions(CancellationToken cancellationToken)
        {
            var tubingInstructions = await _service.GetTubingInstructionsAsync(cancellationToken);

            return Ok(tubingInstructions);
        }

        /// <summary>Returns the tubing instruction for a single drill hole.</summary>
        /// <param name="drillHoleId">Id of the drill hole.</param>
        /// <response code="200">The instruction, with its intervals ordered by sequence.</response>
        /// <response code="404">The hole has no tubing instruction yet.</response>
        [HttpGet("{drillHoleId}")]
        [ProducesResponseType(typeof(TubingInstruction), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetTubingInstructionsByDrillholeId(
            string drillHoleId,
            CancellationToken cancellationToken)
        {
            var tubingInstruction = await _service
                .GetTubingInstructionByDrillholeIdAsync(drillHoleId, cancellationToken);

            return tubingInstruction is null ? NotFound() : Ok(tubingInstruction);
        }

        /// <summary>
        /// Creates or replaces the tubing instruction for a drill hole. The
        /// intervals in the payload replace the stored set wholesale, so ones
        /// left out are deleted.
        /// </summary>
        /// <response code="200">The saved instruction, re-read from the database.</response>
        /// <response code="400">DrillHoleId was missing.</response>
        [HttpPut]
        [ProducesResponseType(typeof(TubingInstruction), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateTubingInstruction(
            [FromBody] TubingInstruction tubingInstruction,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(tubingInstruction.DrillHoleId))
                return Problem("DrillHoleId is required.", statusCode: StatusCodes.Status400BadRequest);

            var saved = await _service.SaveTubingInstructionAsync(tubingInstruction, cancellationToken);

            return Ok(saved);
        }
    }
}
