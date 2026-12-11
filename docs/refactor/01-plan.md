# Refactor plan (approved 2026-12-10)

## Progress
- [x] Phase 0: baseline, characterization tests, screenshots (`00-baseline.md`)
- [x] a1: path aliases + `shared/` moves
- [x] a2: `app/` moves
- [x] a3: one commit per feature into `features/`
- [x] a4: backend feature folders
- [x] b: split oversized files (frontend + backend)
- [x] c: dead and over-wrapped code
- [x] d: performance fixes (frontend F1–F14, backend B1–B5); F5, F6, F7, F9, F10, F12 skipped, see `03-report.md`
- [x] e: lint rules that protect the structure
- [x] Phase 3: verify and write `03-report.md`

The full move map (every file, old → new) is in `01-move-map.md`.

---


## Context
You asked for a structural refactor of the frontend (React 19 + TS) and the backend (.NET 10 + Dapper + SQL Server). The goal is compact, well-structured, faster code with **identical behaviour**. Work happens **directly on `main`**, overriding the `refactor/structure` branch in the brief. Commits stay small, with one area per commit. Nothing is pushed unless you ask.

Plan mode is read-only, so Phase 0 (the baseline) cannot run before this approval. Once you approve:
1. I run Phase 0 and write `docs/refactor/00-baseline.md`.
2. I copy this plan, with checkboxes, into `docs/refactor/01-plan.md`.
3. I execute only the parts you kept.

If Phase 0 turns up something that changes the plan, I stop and tell you.

**The "Raw Extraction" page does not exist.** No file, route or feature flag matches it (`grep -i "raw.?extraction|feature.?flag"` finds nothing). The rule to keep it therefore has nothing to protect. If it lives on another branch or machine, tell me before Phase 2.

**Decisions I need from you** (edit this list; my defaults are in bold):
- **D1, page smoke tests.** Default: **no new library**. The smoke test per page is a scripted pass in the built-in browser: open each route, assert there is no error boundary, take a screenshot. It runs in Phase 0 and Phase 3. The alternative is React Testing Library + happy-dom as devDependencies, so the smoke tests run in `npm test`.
- **D2, oversized test files.** Default: **exempt test files from the 400-line ceiling**, like translations. `summaryRow.test` is 1,398 lines and `masterfile.test` is 911. The characterization tests must stay unchanged, so splitting them would mean moving assertions around.
- **D3, backend pass-through services.** Default: **remove the 11 services that only forward calls**. Controllers then call `I*Repository` directly. The repository interfaces stay, because the characterization tests fake them.
- **D4, caching that can serve stale data.** Default: **skip**. Caching `ReferenceData/GetAll` would mean edits made by acQuire itself to the lookup view appear late, which is a behaviour change. The DB-schema cache in item B3 is included; this one is not.
- **D5, `NEEDS CONFIRMATION` dead code from the last audit.** Default: **keep**. That covers `WellTimeline`, `FinalReportDiagram`, `AirliftDevelopmentPreview` + `developmentFromAirlift`, `summaryColumnFilters` and `constants/referenceTables.ts`.

---

## Phase 0: safety net (first thing after approval)
1. **Record the baseline.** Run every check and record its output.
   - Frontend: `npx tsc -b`, `npm run lint`, `npm test`, `npm run build`.
   - Backend: `dotnet build backend/hydrogeology-aquire-backend.slnx` and `dotnet test` on the same solution.
   - Known red before we start: 2 failing mapper tests (`mapCompletionInstructionToReport.test.ts:86,94`). Last recorded baseline: tests 772/774, lint 6 warnings, main chunk 293.8 KB.
2. **Backend characterization tests**, in `hydrogeology-aquire-backend.Tests/Characterization/`.
   - Extend the existing `TestApp` (a `WebApplicationFactory`) with **fake `I*Repository` implementations** that return fixed models.
   - Write one test per main endpoint (about 25 GET/PUT/DELETE routes). Each test checks the status code plus a JSON snapshot saved under `Snapshots/*.json`, which captures the response shape and enum/null handling.
   - The 2 Wellcad endpoints build their SQL inside the controller. For those, test only the 400 validation paths. After the move in B-a they can get full tests.
3. **Frontend characterization tests** for the core pure functions that have none today:
   - `airliftCalculations`, `caliperCalculations`, `completionCalculations`, `lasParser`
   - the `FinalReportPage` maths, once it has been moved out (the tests are written against the moved functions)

   Each test fixes today's outputs for representative inputs. Smoke tests per D1.
4. **Screenshots.** Start the backend (`dotnet run`) and `npm run dev`, then capture every route in the route table in the built-in browser. Pages that need a hole are captured for one fixed hole ID. Save them to `docs/refactor/screenshots/before/`. Also save the API responses for that hole (each GET as JSON) to `docs/refactor/api-before/`.
   - If SQL Server is unreachable from this machine, I capture the offline states, write that down in the baseline doc, and tell you.
5. **Line counts.** Measure frontend and backend line counts with `git ls-files | wc -l` for later comparison.

---

## 1. Current state

**Stack**
- **Frontend:**
  - Vite 8, TS 6 (strict), react-router 7 data router (needed for `useBlocker`), zustand 5, Tailwind 4
  - `fflate`, `react-to-print`, `lucide-react`
  - Custom i18n with en/fr/mn
  - oxlint, Prettier (config only), and `node --test` with strip-types
- **Backend:**
  - ASP.NET Core on net10, Dapper, Microsoft.Data.SqlClient, Negotiate (Windows) auth, Swagger UI in development
  - xunit tests, 8 in total, covering Health and User only

**Size**
- **Frontend:** 297 files, 52.8k lines including tests (about 38k of app code, 109 test files).
- **Backend:** about 90 `.cs` files.
  - Controllers (15), concrete Services (12), Repositories (12) plus IRepositories (12)
  - Models (45), Infrastructure, `Data/` (connection factory) and `Database/*.sql`

**How features are organised today**
- **Frontend: by layer.** Folders are `api/ hooks/ pages/ components/<feature>/ utils/ types/ mappers/ store/ i18n/`. One feature, for example Tubing, is spread over 8 folders: `pages/TubingInstructionPage`, `components/tubing-instruction/*`, `hooks/useTubingInstruction`, `api/tubingInstruction.api`, `types/tubingInstruction.types`, `mappers/mapTubingInstructionToReport` and 9 `utils/tubing*` files.
- **Backend: by layer.** The flow is Controller → Service → `IRepository` → Dapper, and every service is a pure pass-through (`AirliftService.cs:40-45`). Business rules sit inside repositories, for example the Airlift SINGLE-type reset (`AirliftRepository.cs:349-357`) and the kg/bag maths (`LogCompletionRepository.cs:171-181`). There are 3 exceptions to the layering:
  - `SummaryController` injects 6 repositories directly.
  - `ReferenceTableController` has no service.
  - `WellcadImportController` and `HealthController` write SQL in the controller.

**Keep:**
- The lazy routes, `errorElement` and 404 route
- The `api/base.ts` ProblemDetails mapping
- Request dedupe in the reference-data store
- `useSummary`: batches of 20, at most 2 at once, AbortController
- `SessionMonitor`'s single poller, and single-field zustand selectors
- The virtualized `CaliperTable`, and paging on Summary and Import
- No import cycles (an SCC pass over all 297 files is clean)
- Backend: `CommandDefinition` + CancellationToken everywhere, no sync-over-async, transactions on every multi-statement save, `SqlProblemDetailsHandler`

**Causing problems:**
- **Feature code scattered across layers.** Finding "everything about Airlift" means opening 6 folders. The `utils/` folder has about 110 files with no grouping.
- **God files.** 24 app files exceed 400 lines. The worst are `TubingIntervalEditor.tsx` (999), `resolveMasterfile.ts` (941), `CompletionInstructionDiagram.tsx` (827), `summaryRow.ts` (827), `SummaryPage.tsx` (813) and `ImportPage.tsx` (813).
- **Misleading folder names.** `components/helper/` holds feature components (`DrillholeSelector`, `LithologyLayerEditor`); `utils/DiagramPatterns.tsx` is a component; `mappers/` has 6 files, each used by one feature.
- **Backend boilerplate.** It has 11 pass-through services, and `AddExceptionHandler<SqlProblemDetailsHandler>` is registered twice (`Program.cs:58` and `:111`). Every save writes child rows one INSERT per row, so a caliper LAS save makes thousands of round trips (`CaliperRepository.cs:174`).

---

## 2. Structure recommendation

### Frontend: options compared
| | A. Layer-based (today, tidied) | **B. Feature-based + shared (recommended)** |
|---|---|---|
| Pros | No moves; familiar | A feature's page, components, hooks, API, types and utils sit together. Deleting or changing a feature touches one folder. It fits 16 page-sized features. Import rules become enforceable. |
| Cons | `utils/` and `components/` keep growing; feature boundaries are invisible; nothing stops cross-feature tangles | About 290 file moves (mechanical); report pages import many features (needs clear rules) |

**Why B:** the app is a set of independent sheets (drilling, tubing, caliper…) plus 3 aggregate reports. Feature folders match how the app is changed: one sheet at a time. A small team gains more from locality than from layer purity. Strict FSD-style layers (entities/widgets/processes) would be over-engineering at this size.

### Backend: options compared
| | A. Layered (Controllers/Services/Repositories), tidied | **B. Feature folders (vertical slices, recommended)** |
|---|---|---|
| Pros | Minimal moves | `Features/Airlift/` holds the controller, repository, interface and models: 12 small, self-contained folders. Removing the pass-through services is natural. |
| Cons | 12 empty services stay, or a half-removed layer; one change spans 4–5 folders | About 75 file moves and namespace changes (mechanical; JSON and routes don't change because class names stay) |

Clean/onion architecture with separate projects is **not** recommended. With no domain logic beyond the repositories, it would only add layers.

### Proposed frontend tree
```
frontend/src/
  main.tsx                      (stays here: index.html points at it)
  index.css, vite-env.d.ts, version.ts
  app/
    App.tsx                     router
    layout/                     AppLayout, RouteFallbacks, Sidebar, useMediaQuery, menuItems(+test)
      sidebar/  topbar/         (as today)
    session/                    SessionMonitor, useConnectionStore, useCurrentUserStore,
                                health.api, user.api, currentUser.ts, connection.ts, accessLevel.ts, types
    useLayoutStore.ts
  features/
    summary/                    SummaryPage, components/, hooks/useSummary, useWellDataPresence,
                                utils/ (summaryRow*, summaryColumns, holeProgress, ...), api.ts
    general-info/               GeneralInfoPage, WellPassportPage, components/(cards/), DrillholeSelector,
                                hooks/useGeneralInfo, utils/, api.ts, types.ts
    drilling-instruction/       page, components/ (ReportView, BoreholeInstructionDiagram, Footer, TopInfo), mapper
    reaming-instruction/        page, ReportView, mapper, types.ts
    lithology/                  LithologicalLogDiagram, LithologyLayerEditor, useLithologyLayers, api, types
    tubing-instruction/         page, components/, hooks/useTubingInstruction, utils/ (tubing*), mapper, api, types
    completion-instruction/     page, components/, hooks/useCompletionInstruction, utils/, mapper, api, types
    well-diagram/               CasingString, DiagramPatterns, casingString, casingEquipment, casingVolume,
                                tubingCentralizerPosition, tubingHeadCapGeometry
    caliper/                    page, components/, hooks/useCaliper, utils/ (caliperCalculations, lasParser), mapper, api, types
    airlift/                    page, components/, hooks/useAirlift, utils/ (airlift*), api, types
    log-completion/             page, components/, hooks/useLogCompletion, utils/, api, types
    input-report/               page, hooks/useInputReport, api, types
    completion-report/          page, components/, utils/phaseGrouping
    final-report/               page, components/, utils/ (finalWellProfile, completionVolumes, zoneBoundaries)
    masterfile-import/          ImportPage, hooks/useMasterfileImport, utils/ (parse/read/resolve/sheetGrid)
    wellcad-import/             page, WellcadImportPanel, utils/ (parseWellcadWcl, wellIdMatch, mergeSavedWellcad), api
    reference-tables/           page, utils/ (referenceLookup, referenceColumnOptions), api, types
  shared/
    api/        base.ts, endpoints.ts, project.api.ts, reference.api.ts
    ui/         Button, StatusBanner, Pagination, PageActions, PageStates, InstructionHeader
    form/       NumericInput, AppSelect, AppCheckbox, SearchableSelect, WaterQualitySelect
    hooks/      useReference, useSaveStatus, useUnsavedChanges, useHoleIdInUrl
    store/      useReferenceDataStore, useSelectedDrillholeStore
    i18n/       (whole folder; coverage.ts and reviewTranslations.ts move to frontend/scripts/)
    utils/      format, employeeName, pagination, mapWithConcurrency, diameterConverter, createId,
                intervalValidation, instructionFooterDate, instructionDepth, reamingVisibility,
                holeOptions, concreteApron, casingPurpose, waterQuality
    types/      common.types.ts
  assets/
```

**Rules for placing files**
- **Ownership.** A file used by one feature lives in that feature.
- **Data files used by other features** stay with their owner, and others import them: hooks, API modules and types. For example, `final-report` imports `#features/caliper/hooks/useCaliper.ts`. This applies to about 45 domain files read by the 3 aggregate reports.
- **`shared/`** is only for generic code with no domain owner.
- **Inside a feature:** flat files while there are 6 or fewer; after that, `components/`, `hooks/`, `utils/`. The feature's API module is `api.ts` and its types file is `types.ts`.
- **Tests** sit next to the file they test.

**Naming**
- Components and pages: `PascalCase.tsx`. Pages end in `Page`.
- Hooks: `useCamelCase.ts`. Stores: `useXStore.ts`.
- Utils: `camelCase.ts`. Feature API module: `api.ts`. Feature types: `types.ts`.
- Folders: `kebab-case`.
- Constants: `UPPER_SNAKE`.
- Named exports only (the lazy routes already expect this).

**Import rules**
- `shared/**` may import only `shared/**`.
- `features/X/**` may import `shared/**`, its own files, and other features' `api.ts`, `types.ts`, `hooks/**` and `utils/**`.
- Another feature's components are allowed only from this list:
  - `well-diagram`: used by tubing, completion-instruction and final-report
  - `lithology`: used by drilling and reaming
  - `completion-instruction/components/CompletionInstructionDiagram` and `completionMaterial.utils`: used by final-report
  - `drilling-instruction` diagram, footer and top-info: used by reaming
  - `summary/components/WellDataPresenceTable`: used by general-info (`WellPassportPage`)
- No feature may import another feature's `*Page.tsx`.
- `app/**` may import everything. `features/**` and `shared/**` must not import `app/**`.

**Path aliases.** Use Node subpath imports in `package.json`, `"imports": { "#app/*": "./src/app/*", "#features/*": "./src/features/*", "#shared/*": "./src/shared/*" }`.
- Why not a tsconfig `paths` alias: the tests run on bare Node, which ignores tsconfig `paths`, so an `@/` alias would break `npm test`. Subpath imports work in Node, in TS `moduleResolution: bundler`, and in Vite, with no new library.
- Usage: relative imports inside a feature, `#…` imports across features and to shared.
- The first Phase 2a commit proves all 4 checks work with the aliases. If any tool rejects them, we keep relative imports only.

### Proposed backend tree
```
backend/hydrogeology-aquire-backend/
  Program.cs
  Features/
    Airlift/              AirliftController, AirliftRepository, IAirliftRepository, AirliftReportMapper, Models/ (AirliftReport...)
    Caliper/  CompletionInstruction/  DrillHole/  GeneralInfo/  InputReport/  LithologyLayer/
    LogCompletion/  Project/  ReferenceData/  Summary/  TubingInstruction/
    ReferenceTables/      ReferenceTableController, ReferenceTableRepository, IReferenceTableRepository,
                          ReferenceTableRegistry, ReferenceValueCoercer, DatabaseSchemaReader, Models/
    WellcadImport/        WellcadImportController, WellcadImportRepository (SQL moved out of the controller)
    Health/  User/        (controller + DTO; AccessControlService + Options into User/)
  Infrastructure/         SqlProblemDetailsHandler, Data/ (ISqlConnectionFactory, SqlConnectionFactory), ChildRowWriter, Enums
  Database/               (unchanged)
hydrogeology-aquire-backend.Tests/
  Infrastructure/ (TestApp, StubConnection)  Characterization/ (Fakes/, Snapshots/, *EndpointTests)  EndpointTests.cs
```

**Backend conventions**
- **Namespaces** follow folders: `HydrogeologyAquireBackend.Features.Airlift`. Class names do not change, so `[controller]` routes and JSON stay the same.
- **Shared models.** A model used by 2+ features (for example `Employee`) goes to `Features/Shared/Models` (or `Infrastructure/`).
- **Dependency rule.** Features may depend on `Infrastructure` and on other features' repository interfaces (Summary only). `Infrastructure` depends on no feature.

### Move map
The full old → new list for every file goes into `docs/refactor/01-plan.md` in the first execution step. It is generated from the 297-file inventory and checked to cover every file once. The rules it applies:

**Frontend**

| Old | New |
|---|---|
| `pages/XPage.tsx` | `features/<x>/XPage.tsx` |
| `components/<x>/*` | `features/<x>/components/*` |
| `components/helper/{DrillholeSelector}` | `features/general-info/components/` |
| `components/helper/{LithologicalLogDiagram, LithologyLayerEditor}` | `features/lithology/` |
| `components/helper/{PageActions, PageStates}` | `shared/ui/` |
| `components/helper/createId.ts` | `shared/utils/` |
| `components/ui/*` | `shared/ui/` |
| `components/form/*` | `shared/form/` |
| `components/layout/InstructionHeader` | `shared/ui/` |
| `components/layout/*` (the rest) | `app/layout/` |
| `components/diagram/CasingString`, `utils/DiagramPatterns.tsx` | `features/well-diagram/` |
| `hooks/useX.ts` | owning feature's `hooks/` |
| `hooks/useReference`, `useSaveStatus`, `useUnsavedChanges`, `useHoleIdInUrl` | `shared/hooks/` |
| `api/x.api.ts` | `features/<x>/api.ts` |
| `api/{base, endpoints, project.api, reference.api}` | `shared/api/` |
| `api/{health, user}.api` | `app/session/` |
| `types/x.types.ts` | `features/<x>/types.ts` |
| `types/common.types.ts` | `shared/types/` |
| `mappers/mapX.ts` | owning feature |
| `utils/x.ts` | owning feature's `utils/`, or `shared/utils/` per the inventory |
| `utils/masterfile/*` | `features/masterfile-import/utils/` |
| `utils/wellcad/*` | `features/wellcad-import/utils/`; `mergeSavedWellcad` → input-report |
| `store/useReferenceDataStore`, `useSelectedDrillholeStore` | `shared/store/` |
| `store/useLayoutStore` | `app/` |
| `store/useConnectionStore`, `useCurrentUserStore` | `app/session/` |
| `i18n/*` | `shared/i18n/` |
| `i18n/{coverage, reviewTranslations}` | `frontend/scripts/` |

**Backend**

| Old | New |
|---|---|
| `Controllers/XController.cs`, `Repositories/XRepository.cs`, `IRepositories/IXRepository.cs`, `Models/X*.cs` | `Features/X/` |
| `Services/XService.cs` | deleted in step c (D3) |
| `Services/AccessControlService.cs` | `Features/User/` |
| `Infrastructure/ReferenceTableRegistry.cs` | `Features/ReferenceTables/` |
| `Data/*` | `Infrastructure/Data/` |
| `Helper/Enums.cs` | `Infrastructure/` |

---

## 3. Oversized files (over 250 lines) and split plans
Line counts are from `(Get-Content).Count`. The hard ceiling is 400. Translations (`i18n/messages/*.ts`, about 700 each), SQL scripts and (per D2) test files are exempt.

**Over 400: must split**

| File (lines) | Mixed responsibilities | Split into |
|---|---|---|
| `TubingIntervalEditor.tsx` (999) | List state, per-interval card UI, number parsing, card colours | `TubingIntervalEditor.tsx` (list + add/remove), `TubingIntervalCard.tsx` (one interval), `tubingIntervalInput.ts` (`parseOptionalNumber`, `parseRequiredNumber`, `formatValue`, `intervalCardColors`) |
| `resolveMasterfile.ts` (941) | Types, name matching, final-depth check, one 580-line resolver for all sheets | `masterfile/resolve/types.ts`, `matching.ts` (`normaliseName`, `matchByName`, `nameOf`, `toKeyValue`), `finalDepth.ts`, `resolveGeneralInfo.ts`, `resolveSheets.ts` (tubing/caliper/log/input), `resolveMasterfile.ts` (orchestrator) |
| `CompletionInstructionDiagram.tsx` (827) | Geometry/scale maths, zone layers, labels, legend in one component | `completionDiagramLayout.ts` (pure geometry), `DiagramFillZones.tsx`, `DiagramDepthLabels.tsx`, `CompletionInstructionDiagram.tsx` (composition) |
| `summaryRow.ts` (827) | Row types, date maths, caliper volume, filling zones, `buildSummaryRow` | `summary/utils/summaryRowTypes.ts`, `caliperVolume.ts`, `fillingZones.ts` (`fillingThickness`, `crossoverTopDepth`, densities), `summaryRow.ts` (`buildSummaryRow` + `daysBetween`). The test imports are re-pointed; assertions unchanged. |
| `SummaryPage.tsx` (813) | Filter state and derived lists, filter bar UI, grouped table, CSV | `useSummaryFilters.ts`, `SummaryFilterBar.tsx`, `SummaryTable.tsx`, `SummaryPage.tsx` |
| `ImportPage.tsx` (813) | File pick and parse, issue review and overrides, coverage table | `ImportReviewPanel.tsx`, `ImportCoverageTable.tsx`, `useImportCoverage.ts`, `ImportPage.tsx` |
| `ReferenceTablesPage.tsx` (772) | Load/save/dirty, grid and cell editing, lookups | `useReferenceTableEditor.ts`, `ReferenceTableGrid.tsx`, `referenceRows.ts` (`isNewRow`, keys), page |
| `LogCompletionPage.tsx` (678) | Header form, entries table, validation display | `LogCompletionHeader.tsx`, `LogCompletionEntriesTable.tsx`, page |
| `TubingInstructionPage.tsx` (670) | Edit panel, print section, page guards | `TubingInstructionEditPanel.tsx`, `TubingInstructionPrint.tsx`, page |
| `FinalReportPage.tsx` (647) | About 170 lines of domain maths (`:209-376`) plus constants plus the page | `final-report/utils/finalReportModel.ts` (maths + `FILLING_ZONES`, with characterization tests), page |
| `AirliftPage.tsx` (611) | Session list/select/delete, cross-feature loads, form | `AirliftSessionBar.tsx`, `useAirliftPageData.ts`, page |
| `AirliftPrintView.tsx` (583) | 260-line `WellSchematic` SVG plus the sheet plus formatters | `AirliftWellSchematic.tsx`, `airliftPrintFormat.ts`, `AirliftPrintView.tsx` |
| `CompletionInstructionPage.tsx` (573) | Filling-materials loading, editor, print | `useFillingMaterials.ts`, `CompletionInstructionEditPanel.tsx`, page |
| `CompletionMaterialEditor.tsx` (535) | List, row card, defaults | `CompletionMaterialCard.tsx`; `createDefaultMaterial` → `completionMaterial.utils.ts` |
| `DrillholeSelector.tsx` (533) | Selector, `HoleCombobox` (230 lines), `FilterSelect` | `HoleCombobox.tsx`, `FilterSelect.tsx`, `DrillholeSelector.tsx` |
| `InputReportPage.tsx` (527) | Field config constants, sections | `inputReportFields.ts`, `InputReportSections.tsx`, page |
| `useAirlift.ts` (501) | Date normalisation, session list, load/save | `airliftReportDates.ts`, `useAirliftSessions.ts`, `useAirlift.ts` |
| `parseMasterfile.ts` (492) | 150 lines of types plus the per-sheet parsers | `masterfileTypes.ts`, `parseMasterfile.ts` |
| `GeneralInfoPage.tsx` (482) | Instruction-sheet tabs and constants, page | `InstructionSheetTabs.tsx`, page |
| `useCaliper.ts` (447) | LAS import flow, edit and save | `caliperImport.ts` (pure import/merge helpers), `useCaliper.ts` |
| `TubingInstructionDiagram.tsx` (436) | Geometry plus labels (plus the helpers that come in from step c) | `tubingDiagramLabels.tsx` (`LengthBox`, `AboveGroundLength`), diagram |
| `summaryColumns.ts` (435) | Column builders, group definitions, CSV | `summaryColumnBuilders.ts`, `summaryCsv.ts`, `summaryColumns.ts` (groups) |
| `LithologicalLogDiagram.tsx` (424) | SVG text wrap and overlap helpers, diagram | `lithologyDiagramText.ts`, diagram |
| `SidebarItem.tsx` (422) | Item, `RailItem`, `resolve` | `RailItem.tsx`, `sidebarResolve.ts`, `SidebarItem.tsx` |

**251–400: split only where responsibilities are mixed; otherwise keep**
- **Split:**
  - `CompletionReportSheet` (370): move the table section out.
  - `CompletionReportPage` (375): move data assembly into `useCompletionReportData`.
  - `CasingString.tsx` (370): move the geometry helpers out.
  - `SearchableSelect` (358): move the listbox keyboard logic into `useListboxNavigation`.
  - `CasingCard` (349): move the per-casing row component out.
- **Keep as-is (one cohesive responsibility):**
  - `ReamingInstructionPage` (358), `utils/format.ts` (341), `completionCalculations` (343), `referenceColumnOptions` (356), `LithologyLayerEditor` (337)
  - `DrillingInstructionPage` (332), `readWorkbook` (322), `caliperCalculations` (312), `FinalReportSheet` (311), `CaliperPage` (303)
  - `generalInfoValidation` (298), `common.types` (296), `useTubingInstruction`/`useCompletionInstruction` (298 each)
  - `useInputReport` (294), `useMasterfileImport` (294), `casingVolume` (273), `tubingSections` (278), `AirliftHeaderCard` (252)

**Backend**

| File (lines) | Split into |
|---|---|
| `AirliftRepository.cs` (500) | `AirliftReportMapper.cs` (row type + `ToModel`/`ToParameters`, lines 15-126 and 392-435), `AirliftSql.cs` (SQL text), `AirliftRepository.cs` (read/delete/save). Validation stays in the repository: moving it into a service is a logic move and is out of scope. |
| `ReferenceTableController.cs` (373) | `ReferenceValueCoercer.cs` (`TryCoerce`, 263-341), `ReferenceRowValidator.cs` (187-232), `ReferenceTableSchemaAdjuster` (`AdjustToSchema`, 69-103), thin controller |
| `ReferenceTableRegistry.cs` (371) | `ReferenceColumns.cs` (builders 22-63), registry data (partial file for each table group) |
| `InputReportRepository.cs` (268), `ReferenceTableRepository.cs` (268) | Mapping out; `DatabaseSchemaReader.cs` out of `ReferenceTableRepository` |
| `WellcadImportController.cs` (214) | SQL and transaction → `WellcadImportRepository.cs` (needed by the structure rule, not by size) |

---

## 4. Poorly optimised code
Each fix is one commit with a before/after measurement.

**Frontend (measured by request count in the browser network log, render count from a temporary `<Profiler>` log removed before commit, or `node --test` timing)**

| # | Location | Problem | Fix (same output) | Impact | Risk |
|---|---|---|---|---|---|
| F1 | `SummaryWellPicker.tsx:97,160-175` | Every well's `<li>` + checkbox (up to about 10k) is rendered inside a closed `<details>` and re-rendered on every Summary render | Track `open` via `onToggle` and render the list only when open | High (render cost per keystroke) | low |
| F2 | `SummaryPage.tsx:204-207`, `ImportPage.tsx:241-243` | Page reset to 1 happens in a `useEffect`, so each filter change sends a request that is aborted straight away | `setPage(1)` in the filter `onChange` handlers; delete the effect | 1 fewer request per filter change | low |
| F3 | `SummaryPage.tsx:115,488-533` | Well-ID and depth inputs refetch on every keystroke | Filter on `useDeferredValue` / a 250 ms debounced copy; the input shows the raw text | N keystrokes → 1 request | low |
| F4 | `summaryRow.ts:428,493` | `caliperVolumeLitres` (copy + sort + 2 passes over thousands of LAS readings) runs twice per row | Compute the readings once and reuse them | Half the caliper work per row | low |
| F5 | `SummaryPage.tsx:168-191` | All available wells sorted with 2× `localeCompare` on every filter change | Move the sort into `inScope`; later filters keep order | O(n log n) per keystroke → per scope change | low |
| F6 | `SummaryPage.tsx:673` | Inline `rows.map(...)` gives a new array every render | `useMemo` | Small | low |
| F7 | `SummaryPage` → `useWellDataPresence.ts:25-31` | Caliper and log-completion data refetched per well, although the summary batch already holds them (about 100 extra GETs on a 50-well page) | Pass the loaded data in; fetch only airlift | −2 requests per well | **med** (an error from one well's fetch would show through the batch error instead) |
| F8 | `useWellDataPresence.ts:39-58` | Requests already sent are not aborted when the page changes | Pass an `AbortController` signal | Fewer wasted requests | low |
| F9 | `useReferenceDataStore.ts:159-163` | Projects refetched on every mount when the list is empty | `hasLoadedProjects` flag, like reference data | −1 request per mount (empty case) | low |
| F10 | `CompletionInstructionPage.tsx:36-56` | Filling materials refetched on every visit | Cache in `useReferenceDataStore` next to the other lists | −1 request per visit | low |
| F11 | `ReferenceTablesPage.tsx:99-102,338-345` | Lookup options rebuilt and sorted per cell per render; `JSON.stringify` of both tables per edit | Memoize per-column options; dirty check with an identity check first | Large on big tables | low |
| F12 | `ImportPage.tsx:276-287` | Builds full Summary rows (all the volume maths) only to read `row.present` | `useSummary` option to skip row building | CPU per page | low |
| F13 | `useMasterfileImport.ts:124-128` | Parser, resolver and fflate (about 1.8k lines) download with the Import route even when no file is chosen | Dynamic `import()` on file pick | Import chunk smaller | low |
| F14 | `DrillholeSelector.tsx:342-349` | Search string rebuilt per hole per keystroke | Pre-compute in `useMemo` from `options` | CPU per keystroke | low |

**Not doing (behaviour change or rewrite):**
- **7a, lazy fr/mn catalogues:** shows English for a moment.
- **1e, per-well read cache:** changes how fresh the data is.
- **1b, presence cache:** same reason.
- **Capping the picker list:** changes what the user sees.
- **Generic `useEditableRecord` for 5 hooks:** a large rewrite.

**Backend (measured by SQL command count through a counting `DbConnection` wrapper in a test, plus timing against the real DB where available)**

| # | Location | Problem | Fix | Impact | Risk |
|---|---|---|---|---|---|
| B1 | `CaliperRepository.cs:174` | LAS readings inserted one row per round trip (thousands) | `SqlBulkCopy` into the readings table inside the same transaction, same column values and order | Thousands of round trips → 1 | med |
| B2 | Child-row inserts in Airlift `:483`, Tubing `:193`, Lithology `:83`, InputReport `:225,:251`, LogCompletion `:141,:206`, Completion `:160` | One INSERT per row | Shared `ChildRowWriter` doing multi-row `INSERT … VALUES` in batches (≤ 1000 rows / 2100 params) | N → ⌈N/batch⌉ per save | med |
| B3 | `ReferenceTableRepository.cs:72-102` | Full `INFORMATION_SCHEMA.COLUMNS` scan on every reference-table call | Cache the schema for the process lifetime (it changes only on migration, which means a redeploy) | −1 heavy query per call | low–med |
| B4 | `AirliftRepository.cs:189-197` | List query, then get-by-id: 2 connections, 3 queries | Same result through the existing read path on one connection | −1 connection, −1 query | low |
| B5 | `AirliftRepository.cs:383-384` | Two sequential employee lookups | One `WHERE Id IN (…)` | −1 query per save | low |
| B6 | `SummaryController.cs:67-107` | N+1: 6 repository calls per hole, so up to 120 queries per 20-hole request | Batched `WHERE DrillHoleId IN (SELECT value FROM STRING_SPLIT(@ids, ','))` per sheet, 6 queries in total | 120 → 6 | **high**: 6 new queries that must map exactly. Default **skip, list as a follow-up**; strike this line to drop it, or keep it to include |

**Propose only (not executed):**
- **Indexes,** to check against `sys.indexes` first: the `Database/*.sql` scripts don't match the live schema.
  - `HG_AirliftReport (DrillHoleId, HeaderDate DESC, CreatedDate DESC)`
  - `Sequence` added to the child-table indexes (`AirliftStep`, `TubingInterval`, `LogCompletionEntry`, `InputReportDevelopment`, `InputReportAdditionalWork`)
- **Wellcad `CAST(HoleID AS NVARCHAR)` filter** (`WellcadImportController.cs:143`): fixing it could change which rows match.
- **`ArgumentException` → 500 for validation errors** (about 14 places): mapping them to 400 changes the API contract.
- **MERGE without `HOLDLOCK`:** fixing it changes concurrency behaviour.
- **Every endpoint except `/api/User/Me` is anonymous:** a security change.

**Checked and fine:** no sync-over-async; CancellationToken passed everywhere; no whole-library imports (`lucide-react` and `react-to-print` use named imports); routes already lazy; zustand selectors are single-field; the i18n context is memoized; there is no real O(n²) on large data (the nested `.find`s run over small reference lists).

---

## 5. Dead and over-wrapped code still present

**Frontend**
- `tubing-instruction/helpers/`:
  - `TotalScreenLength` and `TotalTubingLength` are near-identical, used once each. Replace them with one local `LengthBox` in the tubing diagram's labels file.
  - `AboveGroundLength` moves next to the diagram.
  - The `helpers/` folder is deleted.
- `hooks/useConnectionStatus.ts` (used by `SidebarFooter` only) and `hooks/useCurrentUser.ts` (used by `UserMenu` only) are pass-throughs to store selectors. Inline them.
- `i18n/coverage.ts` and `reviewTranslations.ts` are CLI scripts. Move them to `frontend/scripts/`; their npm usage stays the same.
- D5 items: kept by default.
- Test-only exports (`fitsOnePage`, `bagCount`, …) are kept, because their tests document domain rules.

**Backend**
- 11 pass-through services (`Services/*Service.cs` except `AccessControlService`) and their DI lines: remove (D3).
- Duplicate `AddExceptionHandler<SqlProblemDetailsHandler>` (`Program.cs:111`): remove.
- Unused models: `CasingInformation`, `CasingMaterial`, `CasingSupplier`, `DrillingInstruction`, `ReamingInstruction`, `TubingInstructionResponseDto` (and `TubingInstructionTopInfo` + `TubingDiagramState`, which only that DTO uses). Remove.
- **Kept:**
  - `GET TubingInstruction/GetTubingInstructions` is unused by the frontend, but removing it changes the API.
  - Single-caller repository interfaces stay: the test fakes need them.

---

## 6. Execution order (lowest risk first)
After every commit: frontend `tsc -b`, lint, `npm test` and build; backend `dotnet build` and `dotnet test`. Every check must pass or match the baseline. Each step ticks its box in `docs/refactor/01-plan.md`.

| Step | What | Commits | Estimate | Kind |
|---|---|---|---|---|
| 0 | Phase 0: baseline, characterization tests, screenshots, API snapshots | 2–3 | 3–4 h | careful |
| a1 | Aliases (`package.json` `imports`) + `shared/` moves | 1 | 1 h | mechanical |
| a2 | `app/` (layout, session, router) | 1 | 30 min | mechanical |
| a3 | One commit per feature (17 features), leaf features first: wellcad, reference-tables, lithology, well-diagram, caliper, airlift, … summary | 17 | 3–4 h | mechanical |
| a4 | Backend feature folders + namespaces (one commit per 3–4 features) | 4 | 1.5 h | mechanical |
| b | Split the 24 frontend files over 400 lines, the 5 mixed 250–400 files and the 5 backend files: one commit per file | about 34 | 8–10 h | **careful** (extracting sub-components and hooks; props and state must keep the same identity) |
| c | Dead and over-wrapped code: frontend (1 commit), backend services (1), backend models + duplicate handler (1) | 3 | 1 h | mechanical / careful (services) |
| d | Performance F1–F14, B1–B5 (+ B6 if you keep it): one per commit with a measurement | about 19 | 6–8 h | **careful** |
| e | Lint protection, in oxlint `.oxlintrc.json` with no new library: `max-lines` 400 warn (tests and messages excluded by `overrides`), `import/no-cycle` error, `no-restricted-imports` patterns for the import rules (`shared` ↛ `#features`/`#app`, `features` ↛ `#app`, no `*Page` across features) | 1 | 45 min | mechanical |
| 3 | Phase 3: rerun everything, after-screenshots and API diffs, write `docs/refactor/03-report.md` | 1 | 1.5 h | careful |

## Verification (Phase 3)
- All 4 frontend checks and both backend checks are green or match the baseline. The characterization test files are byte-identical to Phase 0, apart from re-pointed import paths.
- Screenshots of every route are compared against `before/`, pixel-diffed with a small Node script (no new dependency), and any difference is explained.
- The API GET responses for the fixed hole are diffed against `api-before/` and must match byte for byte.
- `03-report.md` covers:
  - the final trees and conventions
  - the largest files and total lines, before → after
  - each performance fix with its measured numbers
  - the list of removed code
  - skipped items and follow-ups: B6, indexes, 400 vs 500 errors, auth, lazy locales, `useEditableRecord`
- Nothing is pushed until you ask.
