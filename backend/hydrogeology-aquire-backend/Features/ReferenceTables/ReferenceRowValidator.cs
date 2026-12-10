namespace hydrogeology_aquire_backend.Features.ReferenceTables
{
    /// <summary>
    /// Checks and converts the values of one reference-table row against its
    /// definition. Validated here rather than left to the database, so the
    /// message names the column instead of a constraint. The database still
    /// enforces all of it.
    /// </summary>
    public static class ReferenceRowValidator
    {
        /// <summary>The converted values, and every problem found, in column order.</summary>
        public sealed record Result(
            Dictionary<string, object?> Values,
            IReadOnlyList<KeyValuePair<string, string>> Errors);

        public static Result Validate(
            ReferenceTableDefinition definition,
            IReadOnlyDictionary<string, object?> incoming)
        {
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
            var errors = new List<KeyValuePair<string, string>>();

            foreach (var column in definition.Columns)
            {
                if (!incoming.TryGetValue(column.Name, out var raw))
                    continue;

                if (!ReferenceValueCoercer.TryCoerce(column, raw, out var value, out var problem))
                {
                    errors.Add(new(column.Name, problem!));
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
                    errors.Add(new(
                        column.Name, $"{column.Label} is required."));

                // Length and the option list only mean anything for text.
                if (value is not string text) continue;

                if (column.MaxLength is int max && text.Length > max)
                    errors.Add(new(
                        column.Name,
                        $"{column.Label} must be {max} characters or fewer."));

                if (column.Options is not null &&
                    !string.IsNullOrWhiteSpace(text) &&
                    !column.Options.Contains(text))
                    errors.Add(new(
                        column.Name,
                        $"{column.Label} must be one of: {string.Join(", ", column.Options)}."));
            }

            return new Result(values, errors);
        }
    }
}
