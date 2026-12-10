using System.Text.Json;

namespace hydrogeology_aquire_backend.Features.ReferenceTables
{
    /// <summary>Converts incoming reference-table values to their column types.</summary>
    public static class ReferenceValueCoercer
    {
        /// <summary>
        /// Converts one incoming value to the type its column stores.
        /// <para>
        /// Handles JsonElement, which is what System.Text.Json produces for
        /// an <c>object?</c>, as well as plain CLR values so the method is
        /// usable from a test or another caller.
        /// </para>
        /// </summary>
        public static bool TryCoerce(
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
    }
}
