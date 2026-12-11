# Refactor report

Work done directly on `main`, from the Phase 0 commit `42a4df7` to `17a1631` (82 commits, none pushed). Plan: [`01-plan.md`](01-plan.md). Baseline: [`00-baseline.md`](00-baseline.md). Backend detail: [`backend-notes.md`](backend-notes.md). File move map: [`01-move-map.md`](01-move-map.md).

## Verification

| Check | Baseline | Now |
|---|---|---|
| Frontend `tsc -b` | 0 errors | 0 errors |
| Frontend lint (oxlint) | 0 errors, 6 warnings | 0 errors, the same 6 warnings (now with the structure rules below) |
| Frontend tests | 776 / 778 | 850 / 852 (74 new characterization tests; the same 2 known failures in `mapCompletionInstructionToReport.test.ts`) |
| Frontend build, main chunk | 315.08 kB (87.17 kB gzip) | 314.85 kB (87.11 kB gzip) |
| Backend build | 0 errors, 26 warnings | 0 errors, 24 warnings |
| Backend tests | 8 / 8 | 137 / 137 (97 endpoint snapshots, byte-identical after every backend commit) |

The checks ran after every commit. Frontend commits from the parallel split agents were cherry-picked one at a time onto `main`, and the checks ran after each one.

**Pages.** All 23 routes were compared with a side-by-side text comparison: the pre-refactor frontend (`42a4df7`) and the current one ran at the same time against the same backend. The full visible page text (whitespace ignored) was **identical on all 23 routes**, and no route showed the error boundary.
- The plan's pixel-diffed screenshots were not retaken. The gstack `browse` tool can no longer start (its Playwright browser is missing and would need a download), and the comparison above is stricter about content. `screenshots/before/` is kept.
- Comparing against the old `.txt` captures was unreliable: whether a page showed "Loading…" or "The database could not be reached" depends on the SQL client's 15-second connect timeout and its cached failure.

**Backend against the old backend.** The old and new backends ran side by side with no database and received the same request sequence. They gave identical status codes and messages: 503 "could not be reached", about 15 s on the first call, then immediate.

**Not verified.** No new SQL has run against a real SQL Server, because there is no database on this machine. Before release, on a dev database, save a caliper log from a real LAS file and an Airlift report with both employees set.

## Structure

**Frontend:** `src/{app,features,shared}` with Node subpath aliases (`#app/*`, `#features/*`, `#shared/*`, set in `package.json` `imports`). These work in `tsc`, Vite and `node --test` alike.

```
src/
  main.tsx, index.css, version.ts, vite-env.d.ts
  app/        App.tsx (router), layout/ (sidebar/, topbar/), session/, useLayoutStore
  features/   airlift, caliper, completion-instruction, completion-report, drilling-instruction,
              final-report, general-info, input-report, lithology, log-completion, masterfile-import,
              reaming-instruction, reference-tables, summary, tubing-instruction, wellcad-import, well-diagram
  shared/     api/, form/, hooks/, i18n/, store/, types/, ui/, utils/
scripts/      i18n-coverage.ts, i18n-review.ts (were in src/i18n)
```

**Backend:** `Features/<Name>/` holds each feature's controller, repository and interface, mapper, and `Models/`. `Features/Shared` holds the models used across features, and `Infrastructure/` holds data access, the SQL error handler, `ChildRowWriter` and the enums. The full tree is in `backend-notes.md`.

**Lint rules protecting the structure** (in `frontend/.oxlintrc.json`; each rule was tested against a deliberately broken file):
- `max-lines` 400 as a warning. Tests and translation catalogues are exempt.
- `import/no-cycle` as an error. It resolves the `#` aliases.
- `no-restricted-imports`, with three rules:
  - `shared/` may not import `features/` or `app/`.
  - `features/` may not import `app/`.
  - A feature may not import another feature's `*Page`.

## Sizes

| | Before (`42a4df7`) | After |
|---|---|---|
| Frontend app files (excl. tests, translations) | 252 files, 40,872 lines | 323 files, 43,712 lines |
| Frontend files over 400 lines | 24 (largest 999) | 0 (largest 393) |
| Frontend test files | 64 files, 9,910 lines | 69 files, 11,221 lines |
| Backend app `.cs` | 104 files, 6,556 lines | 96 files, 6,505 lines (largest 500 → 328) |

The frontend grew by about 2,800 lines. That is the cost of splitting files: each new file adds imports, a header comment and prop types. No behaviour was added. The 34 files between 300 and 400 lines are each one cohesive component or hook; the split agents' notes list them.

Largest frontend files now: `TubingIntervalEditor.tsx` 393, `summaryRow.ts` 392, `FinalReportPage.tsx` 378, `GeneralInfoPage.tsx` 372, `useAirlift.ts` 369.

**Split as planned except:**
- **`SearchableSelect.tsx` (358):** left alone. Moving its keyboard logic into a hook would have changed the hook order.
- **`CasingCard.tsx` (349):** left alone. It has no repeated row to pull out.
- **Over-target files split further:** several came out over 400 after the planned extraction, so they were split again. Examples are the tubing batch-casing panel, the completion-instruction state panels, and the summary filling-zone builder.

## Performance

Every fix is its own commit, and its numbers are in the commit message.

### Frontend

These were measured with a throwaway mock API (3 projects × 1,500 holes, request counting), DOM counts in the browser, and `node` micro-benchmarks run against the real modules.

| # | Change | Before → after |
|---|---|---|
| F1 | Summary well picker renders its list only while open | DOM elements on `/summary` 24,957 → 2,457; hidden checkboxes 4,500 → 0 |
| F2 | Summary and Import reset the page during render instead of in an effect | `/Summary/GetRows` on a filter change from page 2: 4 → 2 on both pages (2 stale batches no longer sent) |
| F3 | Well-ID and depth filters debounced (250 ms); the boxes still show and validate every keystroke | Typing "B1234": `GetRows` 7 → 1; per-well presence requests 33 → 2 each |
| F4 | Caliper readings sorted and summed once per summary row | 0.36 → 0.20 ms per row (5,000-reading log); row JSON identical |
| F8 | Well data presence checks cancelled when the page changes | Requests cancelled on a page change 0 → 25 (at 300 ms latency); page 2 still completes |
| F11 | Reference lookup list built once per lookup table; dirty check skips unchanged rows | Grid render (1,000 rows × 2 lookups of 500) 194 → 0.9 ms; dirty check after one edit 0.24 → ~0 ms |
| F13 | Masterfile reader, parser and resolver (with fflate) loaded on file pick | `ImportPage` chunk 44,441 → 18,441 bytes; 26.6 kB loads on first pick |
| F14 | Hole search text built once per hole list | 0.73 → 0.09 ms per keystroke (4,500 holes) |

### Backend

These were measured by counting the SQL commands the real repositories send, with N = 500 child rows. Details are in `backend-notes.md`.

| Save / read | Before | After |
|---|---|---|
| Caliper save (B1, SqlBulkCopy) | 504 round trips | ~6 |
| Airlift save (B2 + B5) | 506 | 9 |
| Tubing / Lithology / Completion save (B2) | 503 / 502 / 504 | 6 / 4 / 6 |
| Input Report / Log Completion save (B2) | 1005 / 1006 | 11 / 10 |
| Airlift latest session (B4) | 2 queries, 2 connections | 1 query, 1 connection |
| Reference-table schema read (B3) | every request | once per app run |

### Visible effects of the speed fixes (intended, small)

- **F3:** the Summary table follows the well-ID and depth boxes about 250 ms after typing stops, not on every key.
- **F1:** the browser's find-in-page (Ctrl+F) no longer finds well IDs inside the closed picker. They are not in the page until it is opened.
- **F13:** the first file pick on `/import` downloads the parser. If the network drops at that moment, the error shown is the browser's module-load error.
- **B3:** a database migration applied while the backend is running is picked up only after a restart.
- **B1:** bad caliper data (for example an out-of-range value) may come back as a generic 500 instead of the mapped SQL message. Values are rounded to 3 decimals in C#, away from zero as SQL Server does, to match `DECIMAL(9,3)`.

## Removed code

- **Frontend:**
  - The `useConnectionStatus` and `useCurrentUser` pass-through hooks; their callers now read the stores directly.
  - The `tubing-instruction/components/helpers/` folder. `TotalTubingLength` and `TotalScreenLength` became one `LengthBox`, and `AboveGroundLength` moved next to it in `TubingDiagramLabels.tsx`.
  - Two `shared → features` imports (types moved into `shared/types`).
  - The `SidebarItem ↔ RailItem` import cycle.
- **Backend:**
  - 11 pass-through services; controllers now call the repositories.
  - The duplicate `AddExceptionHandler` registration.
  - 8 unused models.
  - The SQL that lived in `WellcadImportController`, which moved into a repository.

## Skipped, with reasons

| Item | Why |
|---|---|
| F5: sort once per scope | Measured gain about 0.04 ms per filter change with 4,500 wells; not worth the extra code |
| F6: memoise the summary row-id list | The presence fetch is keyed on a string, so nothing refetches; the saving is a 25-item join |
| F7: reuse summary data for presence checks | Behaviour change: the summary batch is cached across pages while presence always refetches (freshness), and one well's error would show as the batch error |
| F9, F10: cache projects / filling materials | Freshness change, same reason as D4 |
| F12: skip row building on Import | Would change `useSummary`'s API and the Import page's reference loading to save ≤ about 5 ms per page |
| D4: cache `ReferenceData/GetAll` | Freshness change (approved skip) |
| D5: possibly-dead components | Kept as approved: `WellTimeline`, `FinalReportDiagram`, `AirliftDevelopmentPreview`, `summaryColumnFilters`, `constants/referenceTables` |
| Raw Extraction page | It does not exist in this code, so there was nothing to keep |

## Follow-ups (not done)

- **B6, Summary N+1:** batched per-sheet queries would take up to 120 queries per 20 holes down to 6. High risk, so it needs a real database to verify.
- **Indexes:** check `sys.indexes` first, since the `Database/*.sql` scripts don't match the live schema:
  - `HG_AirliftReport (DrillHoleId, HeaderDate DESC, CreatedDate DESC)`
  - `Sequence` on the child tables
- **API contract and security:**
  - `ArgumentException` returns 500; mapping it to 400 would change the API contract.
  - The MERGE statements run without `HOLDLOCK`.
  - Every endpoint except `/api/User/Me` allows anonymous access.
  - The Wellcad `CAST(HoleID AS NVARCHAR)` filter.
- **Frontend:**
  - Load the fr/mn translation catalogues lazily.
  - A shared `useEditableRecord` for the five editor hooks.
  - Fix the 6 existing `exhaustive-deps` lint warnings (each needs a behaviour check).
  - Fix the 2 known failing mapper tests.
- **Small things the split agents noticed and left alone:**
  - The `gelCemenetPatternId` typo.
  - The "Setller (m)" label, which users can see.
  - A shadowed `t` in `ImportReviewPanel`.
  - Some stale header comments in the masterfile parser and resolver.
