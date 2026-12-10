using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Infrastructure
{
    /// <summary>
    /// Every reference table the app can edit, and nothing else.
    /// <para>
    /// Adding a lookup table to the Reference Tables page is a matter of
    /// adding an entry here: the controller, repository and the page's
    /// editor are all driven from this list, so there is no per-table code
    /// to write.
    /// </para>
    /// <para>
    /// It is also the security boundary. The repository builds SQL by
    /// interpolating table and column names, which parameters cannot carry,
    /// so every name it uses comes from here and a key sent by a client is
    /// only ever used as a dictionary lookup.
    /// </para>
    /// </summary>
    public static class ReferenceTableRegistry
    {
        private static ReferenceColumn Text(
            string name, string label, int maxLength, bool required = false) =>
            new()
            {
                Name = name,
                Label = label,
                Kind = ReferenceColumnKind.Text,
                MaxLength = maxLength,
                Required = required,
            };

        private static ReferenceColumn Number(string name, string label) =>
            new() { Name = name, Label = label, Kind = ReferenceColumnKind.Number };

        private static ReferenceColumn Integer(string name, string label) =>
            new() { Name = name, Label = label, Kind = ReferenceColumnKind.Integer };

        private static ReferenceColumn Choice(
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
        private static ReferenceTableDefinition Simple(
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

        private static readonly ReferenceTableDefinition[] Definitions =
        {
            /* ---------------------------------------------------- Drilling */
            new()
            {
                Key = "drilling-diameters",
                Title = "Drilling and reaming diameters",
                Group = "Drilling",
                Table = "HG_DrillingDiameter",
                Columns = new[]
                {
                    Text("Diameter", "Label", 50, required: true),
                    Number("DiameterMm", "mm"),
                    Number("LitresPerMetre", "L/m"),
                    Choice("Usage", "Used for", "drilling", "reaming", "both"),
                    Integer("SortOrder", "Order"),
                },
                OrderBy = "SortOrder, Diameter",
                // General Info points at these, so a deleted size would
                // orphan every hole that used it.
                AllowDelete = false,
            },

            new()
            {
                Key = "core-sizes",
                Title = "Core and casing sizes",
                Group = "Drilling",
                Table = "HG_REF_CoreSize",
                Columns = new[]
                {
                    Text("Name", "Size", 50, required: true),
                    Number("HoleMm", "Hole mm"),
                    Number("CoreMm", "Core mm"),
                    Number("LitresPerMetre", "L/m"),
                    Integer("SortOrder", "Order"),
                },
                OrderBy = "SortOrder, Name",
            },

            new()
            {
                Key = "drilling-phases",
                Title = "Drilling phases",
                Group = "Drilling",
                Table = "HG_REF_DrillingPhase",
                Columns = new[]
                {
                    Text("Name", "Phase", 100, required: true),
                    Choice("Category", "Class",
                        "Productive", "Support", "Non-Productive"),
                    Integer("SortOrder", "Order"),
                },
                OrderBy = "SortOrder, Name",
            },            

            /* ------------------------------------------------------ Tubing */
            new()
            {
                Key = "tubing-sizes",
                Title = "Tubing sizes",
                Group = "Tubing",
                Table = "HG_REF_TubingSize",
                Columns = new[]
                {
                    Number("NominalDn", "DN"),
                    Number("InsideMm", "ID mm"),
                    Number("OutsideMm", "OD mm"),
                    Integer("SortOrder", "Order"),
                },
                OrderBy = "SortOrder, NominalDn",
            },

            new()
            {
                Key = "casing-lengths",
                Title = "Casing joint lengths",
                Group = "Tubing",
                Table = "HG_REF_CasingLength",
                Columns = new[]
                {
                    Text("Supplier", "Supplier", 100, required: true),
                    Number("LengthM", "Length (m)"),
                    // Legacy cap remains selectable for existing data; new rows
                    // distinguish head and bottom fittings independently.
                    Choice("Kind", "Kind", "casing", "screen", "headCap", "bottomCap", "cap"),
                    Integer("SortOrder", "Order"),
                },
                OrderBy = "SortOrder, Supplier, LengthM",
            },

            Simple("screen-materials", "Screen materials", "Tubing", "HG_ScreenMaterial", allowDelete: false),
            Simple("screen-slots", "Screen slots", "Tubing", "HG_REF_ScreenSlot"),
            Simple("thread-types", "Thread types", "Tubing", "HG_REF_ThreadType"),

            new()
            {
                Key = "casing-equipment",
                Title = "Casing equipment",
                Group = "Tubing",
                Table = "HG_REF_CasingEquipment",
                Columns = new[]
                {
                    Text("NameEn", "English", 200, required: true),
                    Text("NameMn", "Монгол", 200),
                    Integer("CaseType", "Case type"),
                    Integer("Category", "Category"),
                },
                OrderBy = "CaseType, NameEn",
                // The tubing string stores these ids on every joint.
                AllowDelete = false,
            },

            /* --------------------------------------------------- Materials */
            new()
            {
                Key = "filling-materials",
                Title = "Filling material properties",
                Group = "Materials",
                Table = "HG_REF_FillingMaterialSpec",
                Columns = new[]
                {
                    Text("NameEn", "English", 100, required: true),
                    Text("NameMn", "Монгол", 100),
                    Number("LitresPerBag", "L/bag"),
                    Number("KgPerBag", "kg/bag"),
                    Number("LitresPerBucket", "L/bucket"),
                    Number("KgPerCubicMetre", "kg/m³"),
                    Number("PlacementMassKgPerL", "kg/L"),
                    Integer("SortOrder", "Order"),
                },
                OrderBy = "SortOrder, NameEn",
            },

            Simple("gravel-sizes", "Gravel sizes", "Materials", "HG_REF_GravelSize", allowDelete: false),
            Simple("clay-plug-types", "Clay plug types", "Materials", "HG_REF_ClayPlugType"),
            Simple("suppliers", "Suppliers", "Materials", "HG_REF_Supplier", allowDelete: false),

            /* ------------------------------------------------------ People */
            new()
            {
                Key = "employees",
                Title = "Employees",
                Group = "People",
                Table = "HG_REF_Employee",
                IdentityKey = true,
                Columns = new[]
                {
                    Text("FirstName", "First name", 100, required: true),
                    Text("LastName", "Last name", 100, required: true),
                    Text("Position", "Position", 100),
                    /*
                     * INT now, pointing at HG_REF_Department.Id. Declaring
                     * it as Text would send an nvarchar into an int column,
                     * and an emptied box would send "" - a conversion error
                     * rather than a cleared field.
                     */
                    Integer("DepartmentId", "Department id"),
                    /*
                     * Contact details last. They are looked up
                     * occasionally; the name, role and department are
                     * what the grid is scanned for, and the column
                     * order here is the order the grid draws.
                     */
                    Text("Phone", "Phone", 50),
                    Text("Email", "Email", 256),
                },
                // Name is gone; sort by the columns that replaced it.
                OrderBy = "LastName, FirstName",
                AllowDelete = false,
            },

            new()
            {
                Key = "departments",
                Title = "Departments",
                Group = "People",
                Table = "HG_REF_Department",
                IdentityKey = true,
                Columns = new[] { Text("Name", "Name", 200, required: true) },
                OrderBy = "Name",
            },

            /*
             * Positions an employee may hold.
             *
             * Code is deliberately absent. It is what the General Info
             * screen matches on to split employees into hydrogeologists and
             * supervisors, so leaving it out of the registry is what stops
             * somebody renaming it here and silently emptying those two
             * dropdowns. The whitelist is doing the job it was built for.
             */
            new()
            {
                Key = "positions",
                Title = "Positions",
                Group = "People",
                Table = "HG_REF_Position",
                IdentityKey = true,
                Columns = new[]
                {
                    Text("Name", "Name", 200, required: true),
                    Integer("SortOrder", "Order"),
                },
                OrderBy = "SortOrder, Name",
                // Employees point at these rows.
                AllowDelete = false,
            },
            Simple("clients", "Clients", "People", "HG_REF_Client", allowDelete: false),

            /* -------------------------------------------------- Operations */
            new()
            {
                Key = "completion-phases",
                Title = "Completion phases",
                Group = "Operations",
                Table = "HG_CompletionPhase",
                Columns = new[]
                {
                    Text("Name", "Phase", 100, required: true),
                    Choice("Category", "Category",
                        "Filling", "Curing", "Operation", "Geophysic", "Standby"),
                    Number("KgPerBag", "kg/bag"),
                    Integer("SortOrder", "Order"),
                },
                OrderBy = "SortOrder, Name",
                // Every completion log row points at a phase.
                AllowDelete = false,
            },

            new()
            {
                Key = "hole-types",
                Title = "Hole types",
                Group = "Operations",
                Table = "HG_REF_HoleType",
                Columns = new[]
                {
                    Text("Name", "Type", 200, required: true),
                    Text("Purpose", "Purpose", 200),
                },
                OrderBy = "Name",
                AllowDelete = false,
            },

            new()
            {
                Key = "coordinate-systems",
                Title = "Coordinate systems",
                Group = "Operations",
                Table = "HG_REF_CoordinateSystem",
                Columns = new[]
                {
                    Text("Name", "Name", 200, required: true),
                    Text("CoordinateX", "X", 50),
                    Text("CoordinateY", "Y", 50),
                    Text("CoordinateZ", "Z", 50),
                },
                OrderBy = "Name",
                AllowDelete = false,
            },

            Simple("airlift-types", "Airlift types", "Operations", "HG_REF_AirliftType"),

            new()
            {
                Key = "settings",
                Title = "Constants",
                Group = "Operations",
                Table = "HG_REF_Setting",
                Columns = new[]
                {
                    Text("Name", "Name", 200, required: true),
                    Number("NumericValue", "Value"),
                    Text("TextValue", "Text", 400),
                    Text("Description", "What it is for", 500),
                },
                OrderBy = "Name",
                // These are read by name from the calculations, so adding
                // or removing one needs a code change to go with it.
                AllowDelete = false,
                ReadOnlyReason =
                    "These are read by name from the calculations, so rows "
                    + "can be edited but not added or removed.",
            },
        };

        private static readonly IReadOnlyDictionary<string, ReferenceTableDefinition> ByKey =
            Definitions.ToDictionary(
                definition => definition.Key,
                StringComparer.OrdinalIgnoreCase);

        public static IReadOnlyList<ReferenceTableDefinition> All => Definitions;

        /// <summary>
        /// The definition for a key, or null when the key is not one of
        /// ours. Callers must treat null as "not found" and go no further —
        /// this is what keeps an arbitrary name out of the SQL.
        /// </summary>
        public static ReferenceTableDefinition? Find(string? key)
        {
            if (string.IsNullOrWhiteSpace(key)) return null;

            return ByKey.TryGetValue(key, out var definition) ? definition : null;
        }
    }
}
