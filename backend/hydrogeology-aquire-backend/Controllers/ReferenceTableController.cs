using hydrogeology_aquire_backend.Infrastructure;
using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace hydrogeology_aquire_backend.Controllers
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
                .Select(definition => AdjustToSchema(definition, schema))
                .Where(definition => definition is not null)
                .Select(definition => definition!)
                .ToList();

            return Ok(available);
        }

        /// <summary>
        /// Trims a definition to the columns this database really has, or
        /// returns null when the table is absent altogether. Every path
        /// that builds SQL goes through this, so a pending migration can
        /// never produce a SELECT naming a column that does not exist.
        /// </summary>
        private static ReferenceTableDefinition? AdjustToSchema(
            ReferenceTableDefinition definition,
            IReadOnlyDictionary<string, HashSet<string>> schema)
        {
            if (!schema.TryGetValue(definition.Table, out var columns))
                return null;

            if (!columns.Contains(definition.KeyColumn)) return null;

            var present = definition.Columns
                .Where(column => columns.Contains(column.Name))
                .ToList();

            if (present.Count == 0) return null;

            if (present.Count == definition.Columns.Count) return definition;

            return new ReferenceTableDefinition
            {
                Key = definition.Key,
                Title = definition.Title,
                Group = definition.Group,
                Table = definition.Table,
                KeyColumn = definition.KeyColumn,
                Columns = present,
                // The registry's ORDER BY may name a column that is not
                // here yet, so it falls back to the key.
                OrderBy = definition.KeyColumn,
                AllowDelete = definition.AllowDelete,
                ReadOnlyReason =
                    "Some columns of this table are missing from the "
                    + "database. Run 06_ReferenceTableEditing.sql to "
                    + "enable them.",
            };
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

            return AdjustToSchema(definition, schema);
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

            /*
             * Validated here rather than left to the database, so the
             * message names the column instead of a constraint. The
             * database still enforces all of it.
             */
            /*
             * The payload arrives as Dictionary<string, object?>, which
             * System.Text.Json fills with JsonElement rather than CLR
             * primitives. Dapper cannot bind a JsonElement — it throws
             * "The member Name of type System.Text.Json.JsonElement cannot
             * be used as a parameter value" — so each value is converted to
             * the type its column expects before it goes anywhere near the
             * repository.
             *
             * Converting per column rather than blindly to string also
             * means a numeric column reaches SQL Server as a number, not
             * as text it has to coerce.
             */
            var values = new Dictionary<string, object?>(
                StringComparer.OrdinalIgnoreCase);

            foreach (var column in definition.Columns)
            {
                if (!request.Values.TryGetValue(column.Name, out var raw))
                    continue;

                if (!TryCoerce(column, raw, out var value, out var problem))
                {
                    ModelState.AddModelError(column.Name, problem!);
                    continue;
                }

                values[column.Name] = value;

                /*
                 * "Empty" differs by type: a blank string for text, a null
                 * for a number. Testing `value as string` for both would
                 * make every required numeric column fail, since a decimal
                 * is never a string.
                 */
                var isEmpty = value is null ||
                    (value is string blank && string.IsNullOrWhiteSpace(blank));

                if (column.Required && isEmpty)
                    ModelState.AddModelError(
                        column.Name, $"{column.Label} is required.");

                // Length and the option list only mean anything for text.
                if (value is not string text) continue;

                if (column.MaxLength is int max && text.Length > max)
                    ModelState.AddModelError(
                        column.Name,
                        $"{column.Label} must be {max} characters or fewer.");

                if (column.Options is not null &&
                    !string.IsNullOrWhiteSpace(text) &&
                    !column.Options.Contains(text))
                    ModelState.AddModelError(
                        column.Name,
                        $"{column.Label} must be one of: {string.Join(", ", column.Options)}.");
            }

            if (!ModelState.IsValid) return ValidationProblem(ModelState);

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

        /// <summary>
        /// Converts one incoming value to the type its column stores.
        /// <para>
        /// Handles JsonElement, which is what System.Text.Json produces for
        /// an <c>object?</c>, as well as plain CLR values so the method is
        /// usable from a test or another caller.
        /// </para>
        /// </summary>
        private static bool TryCoerce(
            ReferenceColumn column,
            object? raw,
            out object? value,
            out string? problem)
        {
            problem = null;
            value = null;

            // Unwrap JsonElement into something ordinary first.
            object? unwrapped = raw;

            if (raw is JsonElement element)
            {
                unwrapped = element.ValueKind switch
                {
                    JsonValueKind.Null or JsonValueKind.Undefined => null,
                    JsonValueKind.String => element.GetString(),
                    JsonValueKind.Number => element.GetDecimal(),
                    JsonValueKind.True => true,
                    JsonValueKind.False => false,
                    _ => element.ToString(),
                };
            }

            if (unwrapped is null)
            {
                value = null;
                return true;
            }

            if (column.Kind == ReferenceColumnKind.Text)
            {
                value = unwrapped as string ?? Convert.ToString(
                    unwrapped, System.Globalization.CultureInfo.InvariantCulture);

                return true;
            }

            // An emptied number box arrives as "", which is a cleared
            // value rather than a bad one.
            if (unwrapped is string text && string.IsNullOrWhiteSpace(text))
            {
                value = null;
                return true;
            }

            decimal number;

            if (unwrapped is decimal already)
            {
                number = already;
            }
            else if (!decimal.TryParse(
                Convert.ToString(
                    unwrapped, System.Globalization.CultureInfo.InvariantCulture),
                System.Globalization.NumberStyles.Any,
                System.Globalization.CultureInfo.InvariantCulture,
                out number))
            {
                problem = $"{column.Label} must be a number.";
                return false;
            }

            if (column.Kind == ReferenceColumnKind.Integer)
            {
                if (number != decimal.Truncate(number))
                {
                    problem = $"{column.Label} must be a whole number.";
                    return false;
                }

                value = (int)number;
                return true;
            }

            value = number;
            return true;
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
