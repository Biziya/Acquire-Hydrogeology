using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace hydrogeology_aquire_backend.Infrastructure
{
    /// <summary>
    /// Turns a database failure into a message that names its cause.
    /// <para>
    /// <c>UseExceptionHandler()</c> with <c>AddProblemDetails()</c> hides the
    /// exception outside Development, so every failed save reached the user as
    /// "An error occurred while processing your request." — true, and useless.
    /// The user could not tell a missing client from a too-long comment.
    /// </para>
    /// <para>
    /// The exception message itself is deliberately NOT returned: it carries
    /// table names, constraint names and sometimes row data. Instead the SQL
    /// error number is mapped to a sentence describing what the user did, and
    /// the full exception is logged for whoever has to investigate.
    /// </para>
    /// </summary>
    public class SqlProblemDetailsHandler : IExceptionHandler
    {
        private readonly ILogger<SqlProblemDetailsHandler> _logger;
        private readonly IProblemDetailsService _problemDetailsService;

        public SqlProblemDetailsHandler(
            ILogger<SqlProblemDetailsHandler> logger,
            IProblemDetailsService problemDetailsService)
        {
            _logger = logger;
            _problemDetailsService = problemDetailsService;
        }

        public async ValueTask<bool> TryHandleAsync(
            HttpContext httpContext,
            Exception exception,
            CancellationToken cancellationToken)
        {
            if (exception is not SqlException sqlException)
                return false;

            var (status, detail) = Describe(sqlException);

            // Everything the message withholds goes to the log instead.
            _logger.LogError(
                sqlException,
                "SQL error {Number} on {Method} {Path}",
                sqlException.Number,
                httpContext.Request.Method,
                httpContext.Request.Path);

            httpContext.Response.StatusCode = status;

            return await _problemDetailsService.TryWriteAsync(
                new ProblemDetailsContext
                {
                    HttpContext = httpContext,
                    ProblemDetails = new ProblemDetails
                    {
                        Status = status,
                        Title = status == StatusCodes.Status409Conflict
                            ? "The record could not be saved."
                            : "The save did not go through.",
                        Detail = detail,
                    },
                });
        }

        /// <summary>
        /// Maps the SQL error numbers this application actually produces.
        /// Anything else keeps its generic message rather than guessing.
        /// </summary>
        private static (int Status, string Detail) Describe(SqlException exception)
        {
            return exception.Number switch
            {
                // A foreign key or check constraint. By far the most common
                // one here: a dropdown left on its placeholder sends "", and
                // "" is a value, not the absence of one.
                547 => (
                    StatusCodes.Status409Conflict,
                    "One of the selected values does not exist, or a value is "
                    + "outside the range the database allows. Check the "
                    + "dropdowns on this sheet — one may be left unselected — "
                    + "and that depths and quantities are not negative."),

                // Duplicate primary key or unique index.
                2601 or 2627 => (
                    StatusCodes.Status409Conflict,
                    "A record like this already exists. Each drillhole can "
                    + "have only one of this sheet, and each row must be "
                    + "unique — a repeated depth or sequence number will do it."),

                // String or binary data would be truncated. 2628 is the newer
                // form, which names the column; 8152 is the older one.
                2628 or 8152 => (
                    StatusCodes.Status400BadRequest,
                    "One of the text fields is longer than the database allows. "
                    + "Shorten the longest comment or description and try again."),

                // Arithmetic overflow converting numeric to numeric.
                8115 or 232 => (
                    StatusCodes.Status400BadRequest,
                    "A number on this sheet is too large for the field it is "
                    + "stored in. Depths and volumes hold up to 999,999.999, "
                    + "and counts up to 32,767."),

                // Cannot insert NULL into a non-nullable column.
                515 => (
                    StatusCodes.Status400BadRequest,
                    "A required field was left empty. Fill in every field "
                    + "marked as required and try again."),

                // Conversion failed, e.g. a date that did not parse.
                241 or 8114 => (
                    StatusCodes.Status400BadRequest,
                    "A value could not be read as the type it is stored in — "
                    + "most often a date or a number. Check the dates and "
                    + "numeric fields on this sheet."),

                // Login failed / cannot open database.
                18456 or 4060 => (
                    StatusCodes.Status503ServiceUnavailable,
                    "The application could not sign in to the database. This "
                    + "is a configuration problem, not something you can fix "
                    + "here — please report it."),

                // Timeout expired, and the transport-level errors.
                -2 => (
                    StatusCodes.Status504GatewayTimeout,
                    "The database took too long to respond. Your changes have "
                    + "not been saved — try again in a moment."),

                53 or 40613 or 10053 or 10054 or 10060 => (
                    StatusCodes.Status503ServiceUnavailable,
                    "The database could not be reached. Your changes have not "
                    + "been saved — try again in a moment."),

                _ => (
                    StatusCodes.Status500InternalServerError,
                    $"The database rejected the save (SQL error {exception.Number}). "
                    + "The full error has been logged — please quote this number "
                    + "when reporting it."),
            };
        }
    }
}
