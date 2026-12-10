# Hydrogeology Acquire — Backend

.NET 10 Web API over SQL Server, using Dapper.

## Database setup

No `CREATE DATABASE` or `CREATE SCHEMA` permission is required. Everything is
created in `dbo` with an `HG_` prefix.

Run in order against `ACQMN01`:

0. `Database/00_PreflightCheck.sql` — read-only. Confirms you have the rights
   the other two scripts need and reports any name collisions.
1. `Database/01_CreateTables.sql` — creates all 25 `dbo.HG_*` tables.
2. `Database/02_SeedReferenceData.sql` — loads lookup values and sample data.

`01` and `02` are idempotent and safe to re-run. `01` drops nothing unless you
uncomment the drop block at the top.

```bash
sqlcmd -S YOUR_SQL_SERVER -d ACQMN01 -i Database/00_PreflightCheck.sql
sqlcmd -S YOUR_SQL_SERVER -d ACQMN01 -i Database/01_CreateTables.sql
sqlcmd -S YOUR_SQL_SERVER -d ACQMN01 -i Database/02_SeedReferenceData.sql
```

Permissions needed: `CREATE TABLE` on the database, plus `ALTER`, `SELECT`,
`INSERT`, `UPDATE` and `DELETE` on the `dbo` schema. The preflight script
checks these for you.

### Why the HG_ prefix

`ACQMN01` looks like an existing Datamine Acquire database, and this project
wants tables called `Project`, `Client`, `Employee` and `Material` — names very
likely already taken in `dbo`. Prefixing avoids that without needing a schema.

Constraint and index names carry the prefix too (`PK_HG_Project`,
`IX_HG_DrillHole_ProjectId`). This matters: **constraint names must be unique
across the entire schema in SQL Server**, so a plain `PK_Project` would fail
against an existing Acquire constraint even though the table name was free.

If you later get rights to a dedicated schema, find/replace `dbo.HG_` → `hg.`
in the two SQL scripts and in `Repositories/*.cs`.

## Tables

All in `dbo`, all prefixed `HG_`:

| Group | Tables |
|---|---|
| Lookups | `HG_CoordinateSystem`, `HG_HoleType`, `HG_Client`, `HG_SubContractor`, `HG_Supplier`, `HG_Rig`, `HG_Material`, `HG_ScreenMaterial`, `HG_ScreenSlot`, `HG_GravelSize`, `HG_ClayPlugType`, `HG_ThreadType`, `HG_DrillingDiameter`, `HG_Diameter`, `HG_CasingEquipment`, `HG_Department`, `HG_Employee` |
| Core | `HG_Project`, `HG_DrillHole`, `HG_GeneralInfo`, `HG_LithologyLayer`, `HG_TubingInstruction`, `HG_TubingInterval`, `HG_CompletionInstruction`, `HG_FillingMaterial` |

Conventions:

- All keys are `NVARCHAR(64)` because every `Id` in the C# models is a `string`
  (values range from `"1"` to `"IZO_459_065_49_001"` to GUID strings).
- Depths and diameters are `DECIMAL(9,3)`.
- Text that can hold Mongolian (`Description`, `NameMn`, `MaximumMaterial`) is
  `NVARCHAR`. The seed script prefixes those literals with `N''`.
- Column names match C# property names exactly so Dapper maps with no config.

## Configuration

The connection string moved out of `appsettings.json` (which had a **plaintext
production password committed to source control** — rotate that credential).
`appsettings.json` now ships an empty value; set the real one via
`appsettings.Development.json`, user secrets, or environment variable:

```
ConnectionStrings__DefaultConnection="Data Source=...;Initial Catalog=ACQMN01;..."
```

CORS origins are also configurable now, under `Cors:AllowedOrigins`.

## What was added

**Data access** — every repository was returning `MockData` even though Dapper
and `Microsoft.Data.SqlClient` were already referenced. All six now query SQL
Server through a new `ISqlConnectionFactory` / `SqlConnectionFactory`.

**New files**

- `Data/ISqlConnectionFactory.cs`, `Data/SqlConnectionFactory.cs`
- `Repositories/ReferenceDataRepository.cs`, `IRepositories/IReferenceDataRepository.cs`
- `Models/ReferenceData.cs`
- `Services/DrillHoleService.cs`, `Services/ReferenceDataService.cs`
- `Controllers/DrillHoleController.cs`, `Controllers/ReferenceDataController.cs`
- `Database/00_PreflightCheck.sql`, `Database/01_CreateTables.sql`, `Database/02_SeedReferenceData.sql`
- `.gitignore` (the zip contained `bin/`, `obj/` and `.vs/`, including a built
  `.exe` and `.suo`)

`GET /api/ReferenceData/GetAll` returns every lookup list in one round trip —
the UI previously had no endpoint to populate its dropdowns.

## Bugs fixed along the way

| Where | Problem |
|---|---|
| `ProjectService.GetProjectByHoleIdAsync` | Returned `null` literally; the awaiting controller would throw `NullReferenceException` on every call. Now queries the DB. |
| `CompletionInstructionController` | Returned `Ok(Task.FromResult(list))`, serialising the `Task` wrapper instead of the list. |
| `DrillHoleRepository` | `GetDrillHolesByProjectAsync` threw `NotImplementedException`, and `IDrillHoleRepository` was never registered in DI. |
| `GeneralInfoRepository.SaveGeneralInfo` | Threw `NotImplementedException`; now a `MERGE` upsert keyed on `DrillHoleId`, exposed as `POST /api/GeneralInfo/SaveGeneralInfo`. |
| Controllers | Several actions had no HTTP verb attribute, so they matched POST/PUT/DELETE too. |

## Known modelling issues — decide before going further

These are design questions in the existing code that I did not want to resolve
unilaterally:

1. **Five orphaned models.** `DrillingInstruction`, `ReamingInstruction`,
   `CasingInformation`, `CasingMaterial` and `CasingSupplier` are a normalised
   alternative to `GeneralInfo`, which flattens all of their fields into one
   row. Nothing references them. **No tables were created for them** to avoid
   two competing sources of truth. Say the word if you want the normalised
   layout instead and I'll split `GeneralInfo` across them.

2. **`CemenetSupplierId` typo.** The C# property is misspelled. The DB column is
   `CementSupplierId` and `GeneralInfoRepository` aliases it, so the JSON the
   frontend receives is unchanged. Worth fixing on both sides together.

3. **Coordinates on the wrong entity.** `CoordinateSystem` carries
   `CoordinateX/Y/Z`, so every hole sharing EPSG:4326 shares one coordinate.
   Coordinates belong on `DrillHole`. The table matches the model for now.

4. **`ClayPlugType` and `ThreadType` are free text** on `GeneralInfo`, while
   the sibling fields are `...Id` foreign keys. Lookup tables exist for both and
   are seeded; switching those two columns to FKs is a small change.

5. **Mock data bugs**, for reference: both employees had `Id = "1"`, the
   lithology layers pointed at `DrillHoleId = "1"` (a hole that does not exist),
   and `GeneralInfo.ProjectId` held a *hole* id. The seed script corrects all
   three.

## Not verified

There is no .NET 10 SDK in the environment I used, so **this has not been
compiled**. The SQL has not been executed against a live server either. Please
build and run the scripts before trusting them.
