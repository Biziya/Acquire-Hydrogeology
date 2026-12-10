# Refactor baseline (Phase 0)

Recorded on 2026-12-10 on `main` at `b3c3587`, before any refactor change.

## Checks

### Frontend
| Check | Result |
|---|---|
| `npx tsc -b` | ✅ 0 errors |
| `npm run lint` (oxlint) | ✅ 0 errors, 6 `exhaustive-deps` warnings |
| `npm test` | ⚠️ 776/778 before the new characterization tests; 840/842 after. The 2 failures already existed: `mappers/mapCompletionInstructionToReport.test.ts` (expect `0`, get `null`). |
| `npm run build` | ✅ main chunk `index-*.js` 315.08 kB (87.17 kB gzip) |

### Backend
| Check | Result |
|---|---|
| `dotnet build backend/hydrogeology-aquire-backend.slnx` | ✅ 0 errors, 26 warnings |
| `dotnet test` | ✅ 8/8 (Health, User/Me) |

A backend process (PID 13804, started outside this work) was already running and locks `bin/`. All builds and tests therefore use a separate artifacts path: `--artifacts-path <scratch>/dotnet-art`.

## Environment limits
- The running backend reports `GET /api/Health` → `{"status":"degraded"}`, and `GET /api/Project/GetProjects` → 503. **SQL Server is not reachable from this machine**, so:
  - The screenshots show the app's no-data and offline states (empty selectors, "No drillhole selected"), not real well data.
  - The API baseline comes from the backend characterization tests, which use fake repositories and JSON snapshots, not from live responses. See `backend-notes.md`.
- There is no React testing library (decision D1). The per-page smoke test is a scripted pass over every route with the gstack `browse` CLI, checking that no error boundary appears.

## Characterization tests added
**Frontend** (`node --test`; they lock in today's outputs, including the surprising ones):

| File | Tests |
|---|---|
| `utils/airliftCalculations.test.ts` | 18 |
| `utils/caliperCalculations.test.ts` | 19 |
| `utils/completionCalculations.test.ts` | 19 |
| `utils/lasParser.test.ts` | 8 |

The `airliftCalculations` test uses a module resolve hook, because that file imports its siblings without a `.ts` extension. The hook can go once those imports get extensions.

**Backend:** `hydrogeology-aquire-backend.Tests/Characterization/` covers one test per main endpoint with JSON snapshots. Details are in `backend-notes.md`.

## Smoke test and screenshots
In `screenshots/before/`, each route has a `.png` and a `.txt` (page text). The dev server ran at `localhost:5176`, against the running backend with no database. Hole routes use `TEST-1`.

Routes captured (23): `summary`, `well-passport`, `general-info`, `import`, `wellcad-import`, `reference-tables`, `airlift`, `log-completion`, `input-report`, `completion-report`, `final-report`, `caliper`, the `:holeId` variants of drilling, reaming, tubing, completion, airlift, log-completion, input-report, completion-report, final-report and caliper, and an unknown route (404). None showed the error boundary.

## Size
| | Files | Lines |
|---|---|---|
| Frontend app (`src/**/*.ts(x)` excluding tests) | 255 | 42,869 |
| Frontend tests | 64 | 9,910 |
| Backend `.cs` | 107 | 6,846 |

Files over 400 lines: 24 frontend app files plus 3 translation catalogues; 1 backend file (`AirliftRepository.cs`, 500).
