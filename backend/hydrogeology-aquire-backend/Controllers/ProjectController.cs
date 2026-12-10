using hydrogeology_aquire_backend.Models;
using hydrogeology_aquire_backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>Projects and the drill holes belonging to them.</summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class ProjectController : ControllerBase
    {
        private readonly ProjectService _projectService;

        public ProjectController(ProjectService projectService)
        {
            _projectService = projectService;
        }

        /// <summary>
        /// Returns every project with its drill holes, each hole carrying its
        /// coordinate system and hole type. This is what populates the hole
        /// picker, so the nested data is included rather than fetched per hole.
        /// </summary>
        /// <response code="200">All projects.</response>
        [HttpGet]
        [ProducesResponseType(typeof(List<Project>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetProjects(CancellationToken cancellationToken)
        {
            var projects = await _projectService.GetProjectsAsync(cancellationToken);

            return Ok(projects);
        }

        /// <summary>Returns the project a drill hole belongs to.</summary>
        /// <param name="holeId">Id of the drill hole.</param>
        /// <response code="200">The owning project.</response>
        /// <response code="404">No hole with that id.</response>
        [HttpGet("{holeId}")]
        [ProducesResponseType(typeof(Project), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetProjectByHoleId(
            string holeId,
            CancellationToken cancellationToken)
        {
            var project = await _projectService.GetProjectByHoleIdAsync(holeId, cancellationToken);

            return project is null ? NotFound() : Ok(project);
        }
    }
}
