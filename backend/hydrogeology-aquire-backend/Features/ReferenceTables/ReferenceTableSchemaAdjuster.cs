namespace hydrogeology_aquire_backend.Features.ReferenceTables
{
    /// <summary>Fits a registry definition to the schema this database really has.</summary>
    public static class ReferenceTableSchemaAdjuster
    {
        /// <summary>
        /// Trims a definition to the columns this database really has, or
        /// returns null when the table is absent altogether. Every path
        /// that builds SQL goes through this, so a pending migration can
        /// never produce a SELECT naming a column that does not exist.
        /// </summary>
        public static ReferenceTableDefinition? AdjustToSchema(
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
    }
}
