using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Features.ReferenceTables
{
    /// <summary>
    /// Editing for the lookup tables behind every dropdown and every
    /// volume calculation — the masterfile's 99_Reference_Tables sheet.
    /// <para>
    /// One endpoint rather than twenty-five near-identical controllers: the
    /// tables differ only in their columns, and those are described in
    /// <c>ReferenceTableRegistry</c>. A table not in that registry does not
    /// exist as far as this controller is concerned, which is what keeps an
    /// arbitrary name out of the SQL.
    /// </para>
    /// </summary>
    [ApiController]
    [Route("api/[controller]/[action]")]
    [Produces("application/json")]
    public class ReferenceTableController : ControllerBase
    {
        private readonly IReferenceTableRepository _repository;

        public ReferenceTableController(IReferenceTableRepository repository)
        {
            _repository = repository;
        }

        /// <summary>
        /// Every editable table, with its columns. The page builds its
        /// editors from this rather than hard-coding them, so a table added
        /// to the registry appears with no frontend change.
        /// </summary>
        [HttpGet]
        [ProducesResponseType(typeof(IReadOnlyList<ReferenceTableDefinition>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetDefinitions(
            CancellationToken cancellationToken)
        {
            /*
             * Only the tables this database actually has.
             *
             * The registry describes the schema after
             * 06_ReferenceTableEditing has run. On a database where it has
             * not, offering a tab whose table is missing means the first
             * click is a 500 that says nothing about the real cause. So the
             * list is filtered to what exists, and a table present but
             * missing some of its new columns keeps the columns it has.
             */
            var schema = await _repository.GetSchemaAsync(cancellationToken);

            var available = ReferenceTableRegistry.All
                .Select(definition => ReferenceTableSchemaAdjuster.AdjustToSchema(definition, schema))
                .Where(definition => definition is not null)
                .Select(definition => definition!)
                .ToList();

            return Ok(available);
        }

        /// <summary>
        /// Resolves a key the client sent, trimmed to this database's
        /// schema. Null means "not one of ours, or not here yet".
        /// </summary>
        private async Task<ReferenceTableDefinition?> ResolveAsync(
            string key,
            CancellationToken cancellationToken)
        {
            var definition = ReferenceTableRegistry.Find(key);
            if (definition is null) return null;

            var schema = await _repository.GetSchemaAsync(cancellationToken);

            return ReferenceTableSchemaAdjuster.AdjustToSchema(definition, schema);
        }

        /// <summary>The rows of one table.</summary>
        /// <response code="404">No such table. The key must be one the registry knows.</response>
        [HttpGet("{key}")]
        [ProducesResponseType(typeof(IReadOnlyList<Dictionary<string, object?>>), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetRows(
            string key,
            CancellationToken cancellationToken)
        {
            var definition = await ResolveAsync(key, cancellationToken);
            if (definition is null) return NotFound();

            var rows = await _repository.GetRowsAsync(definition, cancellationToken);

            return Ok(rows);
        }

        public class SaveReferenceRowRequest
        {
            /// <summary>The row's key. Blank on a new row, and generated.</summary>
            public string? Id { get; set; }

            public Dictionary<string, object?> Values { get; set; } = new();
        }

        /// <summary>Creates or updates one row.</summary>
        /// <response code="400">A required column was left empty, or a value is not one of the allowed options.</response>
        /// <response code="404">No such table.</response>
        [HttpPut("{key}")]
        [ProducesResponseType(typeof(Dictionary<string, object?>), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> SaveRow(
            string key,
            [FromBody] SaveReferenceRowRequest request,
            CancellationToken cancellationToken)
        {
            var definition = await ResolveAsync(key, cancellationToken);
            if (definition is null) return NotFound();

            if (definition.ReadOnlyReason is not null &&
                string.IsNullOrWhiteSpace(request.Id))
            {
                return Problem(
                    definition.ReadOnlyReason,
                    statusCode: StatusCodes.Status400BadRequest);
            }

            var validation = ReferenceRowValidator.Validate(definition, request.Values);

            foreach (var (column, message) in validation.Errors)
                ModelState.AddModelError(column, message);

            if (!ModelState.IsValid) return ValidationProblem(ModelState);

            var values = validation.Values;

            /*
             * A new row on a table whose key the database generates is sent
             * with no id at all, and the repository reads back what SQL
             * Server chose. Generating a GUID for one of those would be
             * rejected outright - error 544, "Cannot insert explicit value
             * for identity column".
             *
             * The rest still get their key here, because nothing else will
             * supply one.
             */
            string? id = request.Id;

            if (string.IsNullOrWhiteSpace(id))
                id = definition.IdentityKey ? null : Guid.NewGuid().ToString();

            var saved = await _repository.SaveRowAsync(
                definition, id, values, cancellationToken);

            return saved is null ? NotFound() : Ok(saved);
        }

        /// <summary>Removes one row.</summary>
        /// <response code="400">This table does not allow deletion.</response>
        /// <response code="404">No such table, or no such row.</response>
        /// <response code="409">The row is still referenced by a drillhole.</response>
        [HttpDelete("{key}/{id}")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> DeleteRow(
            string key,
            string id,
            CancellationToken cancellationToken)
        {
            var definition = await ResolveAsync(key, cancellationToken);
            if (definition is null) return NotFound();

            if (!definition.AllowDelete)
            {
                return Problem(
                    $"{definition.Title} cannot have rows removed, because "
                    + "drillhole records point at them. Edit the row instead.",
                    statusCode: StatusCodes.Status400BadRequest);
            }

            var deleted = await _repository.DeleteRowAsync(
                definition, id, cancellationToken);

            return deleted ? NoContent() : NotFound();
        }
    }
}
