# Backend refactor notes

Behaviour-identical refactor of `backend/`. No route, contract, JSON or
behaviour changes; no new NuGet packages. Every commit builds and passes all
tests, and the characterization snapshots stay byte-identical.

Build/test command (a running backend locks the default `bin/`):

```
dotnet test backend/hydrogeology-aquire-backend.slnx --artifacts-path <scratch>/dotnet-art
```

## Baseline (commit b3c3587)

- Build: OK, 26 warnings (`--no-incremental`): NU1902/NU1903 package
  advisories, CS1573 (missing `<param>` docs on
  controllers), CS1574 (AirliftRepository cref), CS0108 (TestApp).
- Tests: 8/8 pass (Health x 2, User/Me x 6).
- Source: 107 `.cs` files, 6,843 lines by `wc -l` (the audit's 6,846 also
  counts unterminated last lines). App project alone: 104 files, 6,556 lines.
- The database is not reachable from the dev machine; all tests use fakes.

## Step 1 - characterization tests

`hydrogeology-aquire-backend.Tests/Characterization/`

- `CharacterizationApp` wraps `TestApp` with `WithWebHostBuilder` +
  `ConfigureTestServices`, replacing all twelve `I*Repository` registrations
  with fakes (`Fakes/`). The fakes return fixed, fully populated samples
  (`Fakes/Samples*.cs`: every property set, including nested lists, enums,
  nulls and fixed dates) for known ids and null/false for unknown ones, and
  record every call with its arguments (`Fakes/CallLog.cs`).
- Each case sends one request through the real pipeline and compares a JSON
  document - request, status, content type, body, and the repository calls
  the controller made - with `Characterization/Snapshots/<name>.json`
  (copied to the output folder). A missing snapshot is written to the source
  tree and the test fails once. Trace ids and generated GUIDs are scrubbed.
- Summary calls repositories concurrently, so its call list is sorted.
- CS0108 in `TestApp` fixed (`new const string Scheme`).

Result: 105 tests (8 existing + 97 characterization), all passing.

### Endpoints covered (97 snapshots)

| Controller | Routes and cases |
|---|---|
| Project | GetProjects; GetProjectByHoleId (200, 404) |
| DrillHole | GetDrillHolesByProject (200, empty); GetDrillHoleById (200, 404) |
| GeneralInfo | GetGeneralInfo (200, 404); POST SaveGeneralInfo (200, 400 blank id, empty body) |
| LithologyLayer | GetLithologyLayersByDrillholeId (200, empty); PUT UpdateByDrillHoleId (200 with a layer carrying another hole id, empty list, 400) |
| TubingInstruction | GetTubingInstructions; GetTubingInstructionsByDrillholeId (200, 404); PUT UpdateTubingInstruction (200, 400) |
| CompletionInstruction | GetCompletionInstructions (200, 404); PUT UpdateCompletionInstruction (200, 400) |
| Airlift | ListAirliftReportsByDrillHoleId (200, empty); GetAirliftReportById (200, 404); GetAirliftReportByDrillholeId (200, 404); DELETE DeleteAirliftReport (204, 404, 400); PUT UpdateAirliftReport (200, 400, ArgumentException -> 400, minimal body) |
| InputReport | GetInputReportByDrillholeId (200, 404); PUT UpdateInputReport (200, 400) |
| LogCompletion | GetLogCompletionByDrillholeId (200, 404); PUT UpdateLogCompletion (200, 400) |
| Caliper | GetCaliperLogByDrillholeId (200, 404); PUT UpdateCaliperLog (200, 400, negative depth); DELETE DeleteCaliperLog (204, 404) |
| ReferenceData | GetAll |
| ReferenceTable | GetDefinitions (incl. a missing table and a missing column); GetRows (200, trimmed columns, missing table, unknown key); PUT SaveRow (update, generated id, identity insert, cleared number, required, too long, not an option, not a number / not whole, required null, read-only new/existing row, trimmed table new row, repository null, unknown key); DELETE DeleteRow (204, 404, not allowed, unknown key) |
| Summary | GetRows (200 with one known and one unknown hole; 400 for none, duplicate, blank, 21 ids) |
| WellcadImport | 400 paths only: GET with blank id; POST null body, missing ids, too long, file name too long, mismatch, no fields, null fields, 7 fields, unsupported field, negative, too deep, inverted screen |

Health and User/Me stay covered by the original `EndpointTests`.

## Step 2 - feature folders

- `Data/*` -> `Infrastructure/Data/`, `Helper/Enums.cs` -> `Infrastructure/Enums.cs`.
- Everything else -> `Features/<Feature>/` with `git mv` (98 renames detected);
  namespaces follow folders (`hydrogeology_aquire_backend.Features.<Feature>`).
- Lookup models (19) -> `Features/ReferenceData/Models/`; the `ReferenceData`
  aggregate stays at the feature root.
- `DrillHole` and `TubingInterval` (used by several features) -> `Features/Shared/`.
  The six per-hole sheet models stay in their own features even though
  Summary reads them: Summary consumes those features, it does not share
  ownership.
- Namespace/type clash: a feature folder named like its model (`DrillHole`,
  `GeneralInfo`, ...) makes `Features.X` a namespace that hides type `X` from
  sibling features (CS0118). The few files that reference such a type from
  another feature import it with a `using` inside the namespace block, with
  a comment saying why.
- The eight unused models were parked flat in GeneralInfo/TubingInstruction
  for one commit and deleted in step 4b.

## Step 3 - splits

| File | Before | After |
|---|---|---|
| AirliftRepository | 500 | AirliftRepository 194, AirliftReportMapper 220, AirliftSql 147 |
| ReferenceTableController | 373 | controller 183, ReferenceValueCoercer 96, ReferenceRowValidator 82, ReferenceTableSchemaAdjuster 48 |
| ReferenceTableRegistry | 371 | registry 328 (pure data), ReferenceColumns 52 |
| ReferenceTableRepository | 268 | 266 + Infrastructure/Data/DatabaseSchemaReader 52 |
| WellcadImportController | 214 | controller 132, WellcadImportRepository 113, IWellcadImportRepository 48 |

- WellcadImport: the collar project count, insert/update, Input Report update
  and transaction moved verbatim into one repository method, so they still
  share one connection in the same order. Known pre-existing quirk kept: if the
  final re-read fails after `Commit()`, the `catch` calls `Rollback()` on a
  completed transaction, which throws and masks the original error.
- InputReportRepository: parameter mapping not extracted. The file is under
  300 lines and the mapping is a flat projection; moving it would add a file
  without making anything clearer.
- Added `DependencyInjectionTests` (builds every controller from the real
  registrations), because the characterization fakes would hide a broken
  registration. Added full WellcadImport characterization (7 more snapshots)
  with `FakeWellcadImportRepository`.

## Step 4 - dead code

- (a) Removed 11 pass-through services (Airlift, Caliper, CompletionInstruction,
  DrillHole, GeneralInfo, InputReport, LithologyLayer, LogCompletion, Project,
  ReferenceData, TubingInstruction) and their DI lines; controllers take
  `I*Repository`. `AccessControlService` stays.
- (b) Removed the second `AddExceptionHandler<SqlProblemDetailsHandler>()`
  (the handler is registered with `AddSingleton`, not `TryAdd`, so there were
  two instances; the first handles every SqlException, so the second never
  ran) and 8 unreferenced models: CasingInformation, CasingMaterial,
  CasingSupplier, DrillingInstruction, ReamingInstruction,
  TubingInstructionResponseDto, TubingInstructionTopInfo, TubingDiagramState
  (grep: no C# references; the frontend has its own unrelated TS types with
  two of these names).

## Step 5 - performance

### How it is measured

`hydrogeology-aquire-backend.Tests/Sql/`:

- `ScriptedDatabase` is an `ISqlConnectionFactory` whose connections are a
  fake `DbConnection`/`DbCommand`/`DbTransaction`. The real repositories run
  against it through Dapper unchanged; every executed command is recorded
  (one record = one round trip to SQL Server) along with its parameters,
  and readers return scripted `DataTable`s.
- `RoundTripTests` count commands and connections per operation with
  N = 500 child rows. These numbers are measured, not estimated, except where
  noted (SqlBulkCopy needs a real `SqlConnection`).
- `RepositoryWriteTests` snapshot the child rows each save inserts
  (`Snapshots/Sql.*.json`: table, column, value, parameter `DbType`, row
  order), reconstructed from either one-row or multi-row INSERTs. Batching
  must leave these unchanged.
- No database is reachable from this machine, so none of the new SQL has
  been executed against SQL Server. Each fix below lists its risks.

### Baseline (before any fix, N = 500)

| Operation | Commands | Connections |
|---|---|---|
| Caliper save (N readings) | N + 4 = 504 | 2 |
| Airlift save (N steps, supervisor + hydrogeologist ids) | N + 6 = 506 | 2 |
| Airlift latest session for a hole | 2 | 2 |
| TubingInstruction save (N intervals) | N + 3 = 503 | 2 |
| LithologyLayer replace (N layers) | N + 2 = 502 | 2 |
| InputReport save (N developments + N additional work) | 2N + 5 = 1005 | 2 |
| LogCompletion save (N rods + N entries) | 2N + 6 = 1006 | 2 |
| CompletionInstruction save (N materials) | N + 4 = 504 | 2 |
| ReferenceTable schema read, twice | 2 | 2 |

Note: the old comment in CaliperRepository said Dapper sends the readings
"as one batched round trip". It does not: Dapper executes the command once
per element, which the harness confirms (504 commands for 500 readings).

### B1 - Caliper readings: SqlBulkCopy

- Before: N + 4 commands for N readings (504 for 500), measured.
- After: 3 commands before the bulk load (measured: MERGE, id lookup,
  delete) + one SqlBulkCopy (a fixed ~2 round trips: column metadata, then
  the data stream; independent of N) + 1 re-read: about 6, constant.
  The bulk part is analytic: SqlBulkCopy needs a real SqlConnection.
- Same rows: `CaliperReadingBulkCopy.ToDataTable` is checked against the rows
  the old per-row INSERTs sent (`Sql.Caliper.Save.json`), after rounding.
- Semantics kept: same transaction; same columns and row order; duplicate
  depths dropped first-wins as before; `CheckConstraints | FireTriggers |
  KeepNulls` so CHECK constraints, triggers and explicit NULLs behave as for
  INSERT; decimals rounded half away from zero to the DECIMAL(9,3) scale,
  which is what SQL Server does to an INSERT parameter (bulk copy would
  truncate instead).
- Risks: (1) the DECIMAL(9,3) scale is now also written in C#; if the column
  changes, `CaliperReadingBulkCopy.Scale` must change with it. (2) Bad data
  fails differently: an over-long Id or an out-of-range value made INSERT
  raise a SqlException that `SqlProblemDetailsHandler` maps to a message;
  SqlBulkCopy may raise an InvalidOperationException instead (generic 500).
  The controller already rejects negative depths. (3) Bulk copy timeout is
  the default 30 s, like the per-command timeout before.

### B2 - other child rows: `ChildRowWriter` (multi-row INSERT)

`Infrastructure/Data/ChildRowWriter` takes each repository's existing
single-row INSERT, repeats the VALUES tuple once per row (`@Id` ->
`@Id_0`, `@Id_1`, ...) and sends up to min(1000, 2000 / parameters-per-row)
rows per statement (SQL Server: 1000 rows per VALUES list, 2100 parameters
per command). Applied to Airlift steps, Tubing intervals, Lithology layers,
InputReport developments and additional work, LogCompletion rods and
entries, CompletionInstruction filling materials.

Measured, N = 500 children per set:

| Save | Before | After |
|---|---|---|
| Airlift (16 params/row -> 125 rows/stmt) | 506 | 10 |
| TubingInstruction (9 -> 222) | 503 | 6 |
| LithologyLayer (6 -> 333) | 502 | 4 |
| InputReport (15 -> 133; 7 -> 285), 2 x N | 1005 | 11 |
| LogCompletion (4 -> 500; 10 -> 200), 2 x N | 1006 | 10 |
| CompletionInstruction (7 -> 285) | 504 | 6 |

- Same rows: all `Sql.*.Save.json` snapshots (values, order, parameter
  DbType including nulls) are unchanged. The harness caught one difference
  on the way: Dapper leaves DbType unset for DateTime/TimeSpan, so a null
  one must stay unset too (fixed before commit). A 2,345-row test checks
  order and the 2,100-parameter limit across statements.
- Same transaction, same order of statements around it, Sequence values
  computed exactly as before.
- Risks: (1) multi-row VALUES types each column as the union of its rows'
  parameter types before converting to the table column; for decimals the
  union precision could exceed 38 only with values ~1e20 next to values with
  ~20 decimals in the same column, which this data never has. (2) A failing
  row now fails a statement of many rows; the transaction rolls back either
  way, and the SqlException number (e.g. 2627) is the same. (3) Triggers on
  these tables (none in Database/*.sql) would fire once per statement instead
  of once per row.

### B3 - cache the INFORMATION_SCHEMA read

- Before: every ReferenceTable request (GetDefinitions, GetRows, SaveRow,
  DeleteRow) read INFORMATION_SCHEMA.COLUMNS for all of dbo first: 1 extra
  round trip and connection per request (measured: 2 reads -> 2 commands,
  2 connections).
- After: `DatabaseSchemaReader` (singleton) reads once per process and shares
  the result (measured: 2 reads -> 1 command, 1 connection). Thread-safe: the
  first caller starts one shared read under a lock; concurrent callers await
  the same task. A faulted or cancelled read is not cached (tested). The
  shared read is not tied to the first caller's cancellation token; callers
  stop waiting on their own token.
- Risk / behaviour note: a migration applied while the app is running (for
  example 06_ReferenceTableEditing.sql) is now picked up after an app
  restart rather than on the next page load. The cached HashSets are shared;
  the only consumer (`ReferenceTableSchemaAdjuster`) only reads them.

### B4 - Airlift latest session for a hole

- Before: `GetAirliftReportByDrillHoleIdAsync` listed every session of the hole
  (connection 1), then called `GetAirliftReportByIdAsync` for the newest
  (connection 2): measured 2 commands, 2 connections.
- After: one batch, `DECLARE @Id NVARCHAR(4000) = (SELECT TOP 1 Id ... ORDER BY
  HeaderDate DESC, CreatedDate DESC, Id DESC)` followed by the unchanged
  GetById text: measured 1 command, 1 connection.
- Same result: same ordering as the list query; NVARCHAR(4000) is the type
  Dapper gave the string `@Id` parameter of the old second call (no
  assumption about the column type, which the obsolete Database/*.sql may not
  match); both SELECTs use the one value, so header and steps always belong
  to the same session; no session -> NULL -> no row -> null, as before.
- Risk: low. A session created between the two old calls could have been
  missed by the old code; the new batch narrows that window.

### B5 - Airlift employee lookups

- Before: supervisor and hydrogeologist ids were each resolved with their own
  `SELECT ... WHERE Id = @Id` (2 round trips when both are set; measured).
- After: one `SELECT Id, FirstName, LastName ... WHERE Id IN @Ids` (Dapper
  expands the list) inside the same transaction; Airlift save with N = 500
  steps: 506 (baseline) -> 10 (after B2) -> 9.
- Same behaviour, pinned by `AirliftEmployeeLookupTests`, which were also run
  against the previous code (they passed there, apart from the query-count
  assertions): names come from the database; the supervisor is checked first,
  so with two unknown ids the message still names the supervisor's; the same
  person in both roles is one lookup; no ids -> no query and the typed names
  are kept; an unknown id rolls back before the MERGE.
- Risk: low; it assumes HG_REF_Employee.Id is unique (it is the key).

## Final state

### Backend tree (`backend/hydrogeology-aquire-backend`, .cs only)

```
Program.cs
Infrastructure/
  Enums.cs  SqlProblemDetailsHandler.cs
  Data/  ChildRowWriter.cs  DatabaseSchemaReader.cs  ISqlConnectionFactory.cs  SqlConnectionFactory.cs
Features/
  Airlift/                AirliftController  IAirliftRepository  AirliftRepository  AirliftSql  AirliftReportMapper  AirliftReport  AirliftReportSummary
  Caliper/                CaliperController  ICaliperRepository  CaliperRepository  CaliperReadingBulkCopy  Caliper
  CompletionInstruction/  CompletionInstructionController  ICompletionInstructionRepository  CompletionInstructionRepository  CompletionInstruction  FillingMaterial
  DrillHole/              DrillHoleController  IDrillHoleRepository  DrillHoleRepository
  GeneralInfo/            GeneralInfoController  IGeneralInfoRepository  GeneralInfoRepository  GeneralInfo
  Health/                 HealthController  HealthDto
  InputReport/            InputReportController  IInputReportRepository  InputReportRepository  InputReport
  LithologyLayer/         LithologyLayerController  ILithologyLayerRepository  LithologyLayerRepository  LithologyLayer
  LogCompletion/          LogCompletionController  ILogCompletionRepository  LogCompletionRepository  LogCompletion
  Project/                ProjectController  IProjectRepository  ProjectRepository  Project
  ReferenceData/          ReferenceDataController  IReferenceDataRepository  ReferenceDataRepository  ReferenceData
    Models/               19 lookup models (Client, Employee, CasingEquipment, TubingSize, ...)
  ReferenceTables/        ReferenceTableController  IReferenceTableRepository  ReferenceTableRepository  ReferenceTableRegistry
                          ReferenceColumns  ReferenceRowValidator  ReferenceValueCoercer  ReferenceTableSchemaAdjuster  ReferenceTableDefinition
  Shared/                 DrillHole  TubingInterval
  Summary/                SummaryController  SummarySourceRow
  TubingInstruction/      TubingInstructionController  ITubingInstructionRepository  TubingInstructionRepository  TubingInstruction
  User/                   UserController  AccessControlService  AccessControlOptions  CurrentUserDto
  WellcadImport/          WellcadImportController  IWellcadImportRepository  WellcadImportRepository
Database/*.sql            (untouched)
```

Tests: `EndpointTests`, `DependencyInjectionTests`, `Characterization/`
(app variant, fakes, 104 endpoint snapshots), `Sql/` (scripted database,
round-trip and inserted-row tests, 7 row snapshots). 137 tests, all passing.

### Files over 250 lines

| File | Before | After |
|---|---|---|
| AirliftRepository | 500 | 203 (+ AirliftReportMapper 221, AirliftSql 161) |
| ReferenceTableController | 373 | 183 |
| ReferenceTableRegistry | 371 | 328 (only remaining file > 300; pure table data) |
| InputReportRepository | 268 | 264 |
| ReferenceTableRepository | 268 | 242 |

### Line counts (`wc -l`, tracked .cs files)

| | Before | After |
|---|---|---|
| App project | 104 files, 6,556 lines | 96 files, 6,505 lines |
| Tests | 3 files, 287 lines | 22 files, 2,157 lines |
| Total | 107 files, 6,843 lines | 118 files, 8,662 lines |

The app shrank slightly despite the new helpers (ChildRowWriter,
CaliperReadingBulkCopy, DatabaseSchemaReader, Wellcad repository); the
growth is all tests.

### Removed code

- 11 pass-through services: AirliftService, CaliperService,
  CompletionInstructionService, DrillHoleService, GeneralInfoService,
  InputReportService, LithologyLayerService, LogCompletionService,
  ProjectService, ReferenceDataService, TubingInstructionService (+ 11 DI lines).
- Duplicate `AddExceptionHandler<SqlProblemDetailsHandler>()`.
- 8 unused models: CasingInformation, CasingMaterial, CasingSupplier,
  DrillingInstruction, ReamingInstruction, TubingInstructionResponseDto,
  TubingInstructionTopInfo, TubingDiagramState.
- Empty folders Controllers/, Services/, Repositories/, IRepositories/,
  Models/, Data/, Helper/.
- Warnings: 26 -> 24 by the same `--no-incremental` count (CS0108 in
  TestApp and CS1574 in AirliftRepository gone;
  the 12 remaining CS1573 are pre-existing missing `<param>` docs; the rest
  are the NuGet advisories NU1902/NU1903, unchanged).

### Performance summary (N = 500 children per set)

| Operation | Before | After | How |
|---|---|---|---|
| Caliper save | 504 | ~6 | B1, 3 measured + bulk load (analytic) + re-read |
| Airlift save | 506 | 9 | B2 + B5, measured |
| Airlift latest session | 2 (2 connections) | 1 (1 connection) | B4, measured |
| TubingInstruction save | 503 | 6 | B2, measured |
| LithologyLayer replace | 502 | 4 | B2, measured |
| InputReport save (2 x N) | 1005 | 11 | B2, measured |
| LogCompletion save (2 x N) | 1006 | 10 | B2, measured |
| CompletionInstruction save | 504 | 6 | B2, measured |
| ReferenceTable schema, per request | 1 | 0 after the first | B3, measured |

None of this has run against SQL Server; see the risks under each fix.
Worth a smoke test on a dev database before release: save a caliper log
from a real LAS (bulk copy), and an Airlift report with both employees set.

### Not done / follow-ups

- Summary N+1: `GetRows` still runs 6 repository reads per hole (2 holes at
  a time). Batch by hole list.
- Index review (e.g. DrillHoleId on child tables, DataExplorer_Collar HoleID).
- `ArgumentException` -> 400: only Airlift maps it; other repositories'
  ArgumentExceptions (e.g. CentralizerPosition, LogCompletion missing rate)
  still surface as 500.
- `MERGE` without `HOLDLOCK` on the upserts can race under concurrency.
- Anonymous endpoints: everything except /api/User/Me is open.
- WellcadImport `CAST([HoleID] AS NVARCHAR(64)) = @DrillHoleId` is not
  sargable.
- WellcadImport's `catch { Rollback(); }` after a successful `Commit()` (if
  the final re-read fails) throws and hides the original error; kept as is.
- InputReportRepository parameter mapping left in place (see step 3).
- Many model files are under 30 lines (one small DTO each, as before); not
  merged, to keep one type per file.
- ReferenceTableRegistry is 328 lines of table data; it could be split by
  group (partial class) if it grows.
