namespace hydrogeology_aquire_backend.Features.ReferenceTables
{
    /// <summary>
    /// Shorthand for the column and table definitions in
    /// <see cref="ReferenceTableRegistry"/>.
    /// </summary>
    internal static class ReferenceColumns
    {
        public static ReferenceColumn Text(
            string name, string label, int maxLength, bool required = false) =>
            new()
            {
                Name = name,
                Label = label,
                Kind = ReferenceColumnKind.Text,
                MaxLength = maxLength,
                Required = required,
            };

        public static ReferenceColumn Number(string name, string label) =>
            new() { Name = name, Label = label, Kind = ReferenceColumnKind.Number };

        public static ReferenceColumn Integer(string name, string label) =>
            new() { Name = name, Label = label, Kind = ReferenceColumnKind.Integer };

        public static ReferenceColumn Choice(
            string name, string label, params string[] options) =>
            new()
            {
                Name = name,
                Label = label,
                Kind = ReferenceColumnKind.Text,
                MaxLength = 50,
                Options = options,
            };

        /// <summary>A plain id-and-name lookup, which most of these are.</summary>
        public static ReferenceTableDefinition Simple(
            string key, string title, string group, string table,
            bool allowDelete = true) =>
            new()
            {
                Key = key,
                Title = title,
                Group = group,
                Table = table,
                Columns = new[] { Text("Name", "Name", 200, required: true) },
                OrderBy = "Name",
                AllowDelete = allowDelete,
            };
    }
}
