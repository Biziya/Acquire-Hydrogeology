using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Features.DrillHole
{
    // Imported inside the namespace: at file level a sibling feature
    // namespace of the same name would hide these types (CS0118).
    using hydrogeology_aquire_backend.Features.Shared;

    /// <summary>Individual drill holes, with coordinate system and hole type.</summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class DrillHoleController : ControllerBase
    {
        private readonly IDrillHoleRepository _repository;

        public DrillHoleController(IDrillHoleRepository repository)
        {
            _repository = repository;
        }

        /// <summary>Returns every drill hole in a project, ordered by name.</summary>
        /// <param name="projectId">Id of the project.</param>
        /// <response code="200">The holes. An empty array when the project has none.</response>
        [HttpGet("{projectId}")]
        [ProducesResponseType(typeof(List<DrillHole>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetDrillHolesByProject(
            string projectId,
            CancellationToken cancellationToken)
        {
            var holes = await _repository.GetDrillHolesByProjectAsync(projectId, cancellationToken);

            return Ok(holes);
        }

        /// <summary>Returns a single drill hole.</summary>
        /// <param name="holeId">Id of the drill hole.</param>
        /// <response code="200">The hole.</response>
        /// <response code="404">No hole with that id.</response>
        [HttpGet("{holeId}")]
        [ProducesResponseType(typeof(DrillHole), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetDrillHoleById(
            string holeId,
            CancellationToken cancellationToken)
        {
            var hole = await _repository.GetDrillHoleByIdAsync(holeId, cancellationToken);

            return hole is null ? NotFound() : Ok(hole);
        }
    }
}
