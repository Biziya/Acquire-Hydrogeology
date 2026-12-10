namespace hydrogeology_aquire_backend.Features.ReferenceData.Models
{
    public class Employee
    {
        /// <summary>
        /// The column is INT IDENTITY; the query casts it to nvarchar so
        /// the API stays string-keyed and the frontend's id fields do not
        /// have to change.
        /// </summary>
        public string Id { get; set; } = string.Empty;

        public string FirstName { get; set; } = string.Empty;

        public string LastName { get; set; } = string.Empty;

        public string? Phone { get; set; }

        public string? Email { get; set; }

        /// <summary>
        /// Nullable, because the column is. It was a non-nullable string
        /// defaulting to empty, which quietly turned "no department" into
        /// "" on the way out.
        /// </summary>
        public string? DepartmentId { get; set; }

        public string? Position { get; set; }
    }
}
