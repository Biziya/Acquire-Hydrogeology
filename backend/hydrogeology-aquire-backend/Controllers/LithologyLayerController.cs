using hydrogeology_aquire_backend.Models;
using hydrogeology_aquire_backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>Lithology log of a drill hole, ordered by depth.</summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class LithologyLayerController : ControllerBase
    {
        private readonly LithologyLayerService _service;

        public LithologyLayerController(LithologyLayerService lithologyLayerService)
        {
            _service = lithologyLayerService;
        }

        /// <summary>Returns every logged layer for a drill hole, shallowest first.</summary>
        /// <param name="drillHoleId">Id of the drill hole.</param>
        /// <response code="200">The layers. An empty array when none are logged.</response>
        [HttpGet("{drillHoleId}")]
        [ProducesResponseType(typeof(List<LithologyLayer>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetLithologyLayersByDrillholeId(
            string drillHoleId,
            CancellationToken cancellationToken)
        {
            var layers = await _service.GetLithologyLayersAsync(drillHoleId, cancellationToken);

            return Ok(layers);
        }

        /// <summary>
        /// Replaces the whole log for a drill hole with the supplied layers.
        /// The UI edits the log as a unit, so this is a wholesale replace:
        /// layers left out of the payload are deleted.
        /// </summary>
        /// <param name="drillHoleId">Id of the drill hole. Wins over any id on the layers.</param>
        /// <param name="layers">The complete set of layers to keep.</param>
        /// <response code="200">The saved layers, re-read from the database.</response>
        /// <response code="400">DrillHoleId was missing or the body was absent.</response>
        [HttpPut("{drillHoleId}")]
        [ProducesResponseType(typeof(List<LithologyLayer>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UpdateByDrillHoleId(
            string drillHoleId,
            [FromBody] List<LithologyLayer> layers,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(drillHoleId))
                return Problem("DrillHoleId is required.", statusCode: StatusCodes.Status400BadRequest);

            var saved = await _service.ReplaceLithologyLayersAsync(
                drillHoleId, layers ?? new List<LithologyLayer>(), cancellationToken);

            return Ok(saved);
        }
    }
}
