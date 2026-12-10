using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Features.ReferenceData
{
    /// <summary>Lookup lists backing every dropdown in the UI.</summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class ReferenceDataController : ControllerBase
    {
        private readonly IReferenceDataRepository _repository;

        public ReferenceDataController(IReferenceDataRepository repository)
        {
            _repository = repository;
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
            var referenceData = await _repository.GetReferenceDataAsync(cancellationToken);

            return Ok(referenceData);
        }
    }
}
