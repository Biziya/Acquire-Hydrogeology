using hydrogeology_aquire_backend.Models;
using hydrogeology_aquire_backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>
    /// Completion instruction for a drill hole: the gravel, clay and cement
    /// packed around the tubing string once it is in place.
    /// </summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class CompletionInstructionController : ControllerBase
    {
        private readonly CompletionInstructionService _service;

        public CompletionInstructionController(
            CompletionInstructionService completionInstructionService)
        {
            _service = completionInstructionService;
        }

        /// <summary>Returns the completion instruction for a drill hole.</summary>
        /// <param name="drillHoleId">Id of the drill hole.</param>
        /// <response code="200">The instruction, with its filling materials.</response>
        /// <response code="404">The hole has no completion instruction yet.</response>
        [HttpGet("{drillHoleId}")]
        [ProducesResponseType(typeof(CompletionInstruction), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetCompletionInstructions(
            string drillHoleId,
            CancellationToken cancellationToken)
        {
            var completionInstruction = await _service
                .GetCompletionInstructionByDrillholeIdAsync(drillHoleId, cancellationToken);

            return completionInstruction is null ? NotFound() : Ok(completionInstruction);
        }

        /// <summary>
        /// Creates or replaces the completion instruction for a drill hole. The
        /// filling materials in the payload replace the stored set wholesale.
        /// </summary>
        /// <response code="200">The saved instruction, re-read from the database.</response>
        /// <response code="400">DrillHoleId was missing.</response>
        [HttpPut]
        [ProducesResponseType(typeof(CompletionInstruction), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateCompletionInstruction(
            [FromBody] CompletionInstruction completionInstruction,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(completionInstruction.DrillHoleId))
                return Problem("DrillHoleId is required.", statusCode: StatusCodes.Status400BadRequest);

            var saved = await _service.SaveCompletionInstructionAsync(
                completionInstruction, cancellationToken);

            return Ok(saved);
        }
    }
}
