using Microsoft.AspNetCore.Mvc;
using hydrogeology_aquire_backend.Features.Caliper;
using hydrogeology_aquire_backend.Features.CompletionInstruction;
using hydrogeology_aquire_backend.Features.GeneralInfo;
using hydrogeology_aquire_backend.Features.InputReport;
using hydrogeology_aquire_backend.Features.LogCompletion;
using hydrogeology_aquire_backend.Features.TubingInstruction;

namespace hydrogeology_aquire_backend.Features.Summary
{
    /// <summary>
    /// A batch read of existing per-hole records for the Summary table.
    /// This does not assume the obsolete Database/*.sql schema, create new
    /// views, or calculate a second version of the Summary business rules.
    /// </summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public sealed class SummaryController : ControllerBase
    {
        private const int MaxBatchSize = 20;
        private const int ConcurrentHoles = 2;

        private readonly IGeneralInfoRepository _general;
        private readonly ITubingInstructionRepository _tubing;
        private readonly ICompletionInstructionRepository _completion;
        private readonly IInputReportRepository _input;
        private readonly ILogCompletionRepository _log;
        private readonly ICaliperRepository _caliper;

        public SummaryController(
            IGeneralInfoRepository general,
            ITubingInstructionRepository tubing,
            ICompletionInstructionRepository completion,
            IInputReportRepository input,
            ILogCompletionRepository log,
            ICaliperRepository caliper)
        {
            _general = general;
            _tubing = tubing;
            _completion = completion;
            _input = input;
            _log = log;
            _caliper = caliper;
        }

        /// <summary>
        /// Returns one source bundle per hole. Repeat query parameters:
        /// /api/Summary/GetRows?holeIds=A&amp;holeIds=B
        /// The UI supplies hole IDs from the already loaded collar view.
        /// </summary>
        [HttpGet]
        [ProducesResponseType(typeof(List<SummarySourceRow>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> GetRows(
            [FromQuery] string[] holeIds,
            CancellationToken cancellationToken)
        {
            if (holeIds is null || holeIds.Length == 0 ||
                holeIds.Length > MaxBatchSize ||
                holeIds.Any(string.IsNullOrWhiteSpace) ||
                holeIds.Distinct(StringComparer.Ordinal).Count() != holeIds.Length)
            {
                return BadRequest($"Supply 1-{MaxBatchSize} distinct nonempty holeIds.");
            }

            // Each repository opens its own connection. Read just two holes
            // at a time, rather than opening 6 * batch-size connections.
            using var gate = new SemaphoreSlim(ConcurrentHoles);
            var rows = new SummarySourceRow[holeIds.Length];
            await Task.WhenAll(holeIds.Select(async (holeId, index) =>
            {
                await gate.WaitAsync(cancellationToken);
                try
                {
                    rows[index] = await ReadHoleAsync(holeId, cancellationToken);
                }
                finally
                {
                    gate.Release();
                }
            }));

            return Ok(rows);
        }

        private async Task<SummarySourceRow> ReadHoleAsync(
            string holeId, CancellationToken cancellationToken)
        {
            // Missing sheets are normal and return null. A database fault is
            // NOT silently translated into an empty sheet; otherwise a
            // column filter could omit a matching well with no warning.
            var general = _general.GetGeneralInfoAsync(holeId, cancellationToken);
            var tubing = _tubing.GetTubingInstructionByDrillHoleIdAsync(holeId, cancellationToken);
            var completion = _completion.GetCompletionInstructionByDrillholeIdAsync(holeId, cancellationToken);
            var input = _input.GetInputReportByDrillHoleIdAsync(holeId, cancellationToken);
            var log = _log.GetLogCompletionByDrillHoleIdAsync(holeId, cancellationToken);
            var caliper = _caliper.GetCaliperLogByDrillHoleIdAsync(holeId, cancellationToken);

            await Task.WhenAll(general, tubing, completion, input, log, caliper);

            return new SummarySourceRow
            {
                HoleId = holeId,
                GeneralInfo = await general,
                Tubing = await tubing,
                Completion = await completion,
                InputReport = await input,
                LogCompletion = await log,
                Caliper = await caliper,
            };
        }
    }
}
