namespace hydrogeology_aquire_backend.Features.ReferenceTables
{
    public enum ReferenceColumnKind
    {
        Text,
        Number,
        Integer
    }

    public class ReferenceColumn
    {
        public string Name { get; init; } = string.Empty;

        /// <summary>What the column is called on screen.</summary>
        public string Label { get; init; } = string.Empty;

        public ReferenceColumnKind Kind { get; init; } = ReferenceColumnKind.Text;

        public bool Required { get; init; }

        /// <summary>Text length the column holds, for the input's maxlength.</summary>
        public int? MaxLength { get; init; }

        /// <summary>Fixed set of allowed values, where the table has a CHECK.</summary>
        public IReadOnlyList<string>? Options { get; init; }
    }

    /// <summary>
    /// One editable reference table.
    /// <para>
    /// This registry is a whitelist, and it is the only reason the generic
    /// endpoint is safe: table and column names are interpolated into SQL
    /// because they cannot be parameterised, so nothing reaches the database
    /// that is not spelled out here. A name arriving from the client is only
    /// ever used to look up an entry — never to build SQL.
    /// </para>
    /// </summary>
    public class ReferenceTableDefinition
    {
        /// <summary>The key the API uses, e.g. "clients".</summary>
        public string Key { get; init; } = string.Empty;

        public string Title { get; init; } = string.Empty;

        /// <summary>Which tab on the Reference Tables page this belongs to.</summary>
        public string Group { get; init; } = string.Empty;

        /// <summary>Unqualified table name. Always prefixed with dbo. in SQL.</summary>
        public string Table { get; init; } = string.Empty;

        /// <summary>Primary key column. Edited only when creating a row.</summary>
        public string KeyColumn { get; init; } = "Id";

        /// <summary>
        /// Whether the database generates the key itself.
        /// <para>
        /// True for the tables migrated to INT IDENTITY. Their key must be
        /// left out of the INSERT entirely - naming it raises SQL Server
        /// error 544, "Cannot insert explicit value for identity column" -
        /// and read back with SCOPE_IDENTITY() afterwards.
        /// </para>
        /// <para>
        /// False for the tables still on nvarchar keys, where the API
        /// generates a GUID because nothing else will.
        /// </para>
        /// </summary>
        public bool IdentityKey { get; init; }

        public IReadOnlyList<ReferenceColumn> Columns { get; init; } =
            Array.Empty<ReferenceColumn>();

        public string OrderBy { get; init; } = "Id";

        /// <summary>
        /// Rows that other tables point at cannot be deleted without
        /// breaking them, so deletion is off unless a table is genuinely
        /// free-standing.
        /// </summary>
        public bool AllowDelete { get; init; } = true;

        /// <summary>
        /// Why a table is fixed, shown instead of the Add and Delete
        /// buttons. Null means fully editable.
        /// </summary>
        public string? ReadOnlyReason { get; init; }
    }
}
