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
- CS0108 in `TestApp` fixed (`new const string Scheme`): 26 -> 25 warnings.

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
