using hydrogeology_aquire_backend.Models;
using hydrogeology_aquire_backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
{
    /// <summary>Lookup lists backing every dropdown in the UI.</summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class ReferenceDataController : ControllerBase
    {
        private readonly ReferenceDataService _service;

        public ReferenceDataController(ReferenceDataService referenceDataService)
        {
            _service = referenceDataService;
        }

        /// <summary>
        /// Every lookup list the UI needs, in one call. Deliberately one
        /// endpoint rather than one per list: the frontend loads all of them on
        /// startup, and a dozen parallel requests bought nothing.
        /// </summary>
        /// <response code="200">All reference lists.</response>
        [HttpGet]
        [ProducesResponseType(typeof(ReferenceData), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
        {
            var referenceData = await _service.GetReferenceDataAsync(cancellationToken);

            return Ok(referenceData);
        }
    }
}
