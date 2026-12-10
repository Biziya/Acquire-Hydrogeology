import { Fragment, useMemo, useRef } from "react";
import { useLogCompletion } from "../hooks/useLogCompletion";
import { useReference } from "../hooks/useReference";
import { useSelectedHoleStore } from "../store/useSelectedDrillholeStore";

import {
  expectedWeightKg,
  formatDateTime,
  formatHours,
  formatNumber,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "../utils/completionCalculations";

import { PageActions } from "../components/helper/PageActions";
import { PageStates } from "../components/helper/PageStates";
import { formatBags } from "../utils/format";
import { NumericInput } from "../components/form/NumericInput";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges";
import { validateLogEntries } from "../utils/logCompletionValidation";
import { SearchableSelect } from "../components/form/SearchableSelect";
import { StatusBanner } from "../components/ui/StatusBanner";
import { employeeNameById } from "../utils/employeeName.ts";
import { useReactToPrint } from "react-to-print";
import { Button } from "../components/ui/Button";
import { LogCompletionBlankForm } from "../components/log-completion/LogCompletionBlankForm";

function parseNumber(value: string): number | null {
  const trimmed = value.trim();

  if (trimmed === "") {
    return null;
  }

  const parsed = Number(trimmed);

  return Number.isFinite(parsed) ? parsed : null;
}

export function LogCompletionPage() {
  const project = useSelectedHoleStore((state) => state.project);
  const hole = useSelectedHoleStore((state) => state.hole);
  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);

  const { completionPhases, employees, subcontractors } = useReference();

  const {
    activeLog,
    derivedEntries,

    isEditing,
    isLoading,
    isSaving,
    isMissing,
    error,

    startEditing,
    startNewLog,
    cancelEditing,
    saveEditing,

    updateStartDateTime,

    updateEntry,
    addEntry,
    removeEntry,
    moveEntry,

  } = useLogCompletion(hole?.holeId);

  const phaseById = useMemo(
    () => new Map(completionPhases.map((phase: any) => [phase.id, phase])),
    [completionPhases],
  );

  /*
   * The log had no validation at all. A row could start before the row
   * above it, which gives that row a negative duration, and the filling
   * column could be recorded as moving downwards. Both saved, and both
   * corrupt the hour and volume totals on the Completion and Final
   * reports, which are sums over this log.
   */
  /*
   * Grouped by category, which is what makes 25 options navigable: the
   * five "Standby - ..." phases sit together instead of being scattered
   * down the list by sort order. The bag weight rides along as a hint,
   * since it is what decides the weight column.
   */
  const phaseOptions = useMemo(
    () =>
      completionPhases.map((phase: any) => ({
        value: phase.id,
        label: phase.name,
        group: phase.category,
        hint: phase.kgPerBag ? `${phase.kgPerBag} kg/bag` : undefined,
      })),
    [completionPhases],
  );

  const logValidation = useMemo(
    () =>
      validateLogEntries(derivedEntries, {
        maxDepth:
          generalInfo?.reamingDepthInstruction ??
          hole?.maxDepth ??
          null,
      }),
    // hole.maxDepth, not the hole object: it is rebuilt every render.
    [derivedEntries, generalInfo, hole?.maxDepth],
  );

  // Header values come from the general info sheet, exactly as the Excel
  // header pulls them from General_Info rather than being typed again.
  const subcontractorName =
    subcontractors.find((item) => item.id === generalInfo?.subContractorId)
      ?.name ?? "-";

  const hydrogeologistName =
    employeeNameById(employees, generalInfo?.hydrogeologistId) ||
    "-";

  const supervisorName =
    employeeNameById(employees, generalInfo?.supervisorId) ||
    "-";

  /*
   * The blank form prints from its own hidden node rather than from
   * the page: the screen is an editor full of inputs and buttons, and
   * what is wanted on paper is an empty grid.
   */
  const blankFormRef = useRef<HTMLDivElement | null>(null);

  const handlePrintBlank = useReactToPrint({
    contentRef: blankFormRef,
    documentTitle: `completion-log-blank-${hole?.holeId ?? ""}`,
  });

  /** Phase names, printed beside the log as a reference list. */
  const phaseNames = useMemo(
    () =>
      completionPhases
        .map((phase: any) => String(phase.name ?? ""))
        .filter((name: string) => name !== ""),
    [completionPhases],
  );

  const totalWeightKg = derivedEntries.reduce(
    (total: number, entry: any) => total + (entry.weightKg ?? 0),
    0,
  );


  /*
   * Edits were discarded silently when another sidebar item was
   * clicked. (TC-LOG-608)
   */
  useUnsavedChanges({
    isDirty: isEditing,
    message:
      "The completion log has unsaved changes. Leave the page and lose them?",
  });

  const isReadOnly = !isEditing;

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-5">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Completion log &mdash; filling
          </h1>
          <p className="text-sm text-slate-500">
            Дуусгалтын бүртгэл – Дүүргэлт
            {hole ? ` · ${hole.holeId}` : ""}
            {project ? ` · ${project.projectId}` : ""}
          </p>
        </div>

        {/*
          A blank form to carry to the rig, filled in by hand and typed
          up afterwards. Offered whether or not a log exists yet: the
          point of it is to be taken out before anything is recorded.
          It needs a hole only for the header.
        */}
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            disabled={!hole}
            onClick={handlePrintBlank}
            title={
              hole
                ? "Print an empty completion log for the rig"
                : "Apply a drillhole first"
            }
          >
            Print blank form
          </Button>

          <PageActions
          canEdit={Boolean(activeLog) && !isEditing}
          isEditing={isEditing}
          isSaving={isSaving}
          canSave={logValidation.canSave}
          onEdit={startEditing}
          onCancel={cancelEditing}
          onSave={() => {
            void saveEditing().catch(() => {
              // Surfaced through the hook's error state.
            });
          }}
          />
        </div>
      </div>

      {/*
        The phase list is reference data. An empty dropdown means the
        lookup table has no rows, which is a deployment problem, not
        something the user can fix by clicking - so it says so rather
        than showing a dropdown with nothing in it.
      */}
      {isEditing && completionPhases.length === 0 && (
        <StatusBanner tone="error">
          No completion phases are available, so the Phase column cannot be
          filled in. The HG_CompletionPhase lookup table is empty — it is
          seeded by 04_CompletionLogTables.sql.
        </StatusBanner>
      )}

      {isEditing && logValidation.issues.length > 0 && (
        <StatusBanner tone={logValidation.canSave ? "warning" : "error"}>
          {logValidation.canSave
            ? "Check the highlighted rows."
            : "Fix the highlighted rows before saving."}
        </StatusBanner>
      )}

      <PageStates
        hasHole={Boolean(hole)}
        isLoading={isLoading}
        error={error}
        isMissing={isMissing && !isEditing}
        missingTitle={`No completion log for ${hole?.holeId ?? ""} yet`}
        onStartNew={startNewLog}
        subject="completion log"
      />

      {activeLog && (
        <>
          {/* Header ------------------------------------------------------ */}
          <section className="mb-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Цооногийн / Hole N°
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {activeLog.drillHoleId || "-"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">
                  Компани / Subcontractor
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {subcontractorName}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">
                  Ахлагч / Hydrogeologist
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {hydrogeologistName}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">
                  Ахлагч / Supervisor
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {supervisorName}
                </p>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-4">
              <label className="text-xs font-medium text-slate-500">
                Эхлэх огноо ба цаг / Start date and time
              </label>

              {isReadOnly ? (
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatDateTime(activeLog.startDateTime)}
                </p>
              ) : (
                <input
                  type="datetime-local"
                  value={toDateTimeLocalValue(activeLog.startDateTime)}
                  onChange={(event) =>
                    updateStartDateTime(
                      fromDateTimeLocalValue(event.target.value),
                    )
                  }
                  className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              )}
            </div>
          </section>

          <div className="min-w-0">
            {/* Phase log ------------------------------------------------ */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Log
                  </h2>
                  <p className="text-xs text-slate-500">
                    Each row ends when the next begins, so the order matters.
                  </p>
                </div>

                {!isReadOnly && (
                  <button
                    onClick={addEntry}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Add row
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px] text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                      <th className="py-2 font-medium">From</th>
                      <th className="py-2 font-medium">To</th>
                      <th className="py-2 font-medium">Hours</th>
                      <th className="py-2 font-medium">Bottom</th>
                      <th className="py-2 font-medium">Top</th>
                      <th className="py-2 font-medium">Phase</th>
                      <th className="py-2 font-medium">Bags</th>
                      <th className="py-2 font-medium">Weight (kg)</th>
                      <th className="py-2 font-medium">Comment</th>
                      {!isReadOnly && <th className="py-2" />}
                    </tr>
                  </thead>

                  <tbody>
                    {derivedEntries.length === 0 && (
                      <tr>
                        <td
                          colSpan={isReadOnly ? 9 : 10}
                          className="py-6 text-center text-xs text-slate-400"
                        >
                          No log rows yet.
                        </td>
                      </tr>
                    )}

                    {derivedEntries.map((entry: any, index: number) => {
                      const phase = entry.phaseId
                        ? phaseById.get(entry.phaseId)
                        : undefined;

                      const suggestedWeight = expectedWeightKg(
                        entry.bags,
                        phase ?? null,
                      );

                      // Flag a hand-edited weight rather than overwriting it:
                      // the sheet has rows that deliberately override the
                      // multiplier, so this is information, not an error.
                      const isWeightOverridden =
                        suggestedWeight !== null &&
                        entry.weightKg !== null &&
                        Math.abs(suggestedWeight - entry.weightKg) > 0.001;

                      const rowIssues =
                        logValidation.issuesById.get(entry.id) ?? [];

                      const hasRowError = rowIssues.some(
                        (issue) => issue.severity === "error",
                      );

                      return (
                        <Fragment key={entry.id}>
                        <tr
                          className={`border-b border-slate-100 ${
                            hasRowError ? "bg-[var(--color-danger-soft)]" : ""
                          }`}
                        >
                          <td className="py-1.5 pr-2">
                            {isReadOnly ? (
                              formatDateTime(entry.fromDateTime)
                            ) : (
                              <input
                                type="datetime-local"
                                aria-invalid={rowIssues.some(
                                  (issue) => issue.field === "fromDateTime",
                                )}
                                value={toDateTimeLocalValue(entry.fromDateTime)}
                                onChange={(event) =>
                                  updateEntry(
                                    entry.id,
                                    "fromDateTime",
                                    fromDateTimeLocalValue(event.target.value),
                                  )
                                }
                                className="rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            )}
                          </td>

                          {/* Derived: the next row's start time. */}
                          <td className="py-1.5 pr-2 text-slate-500">
                            {formatDateTime(entry.toDateTime)}
                          </td>

                          <td className="py-1.5 pr-2 text-slate-500">
                            {formatHours(entry.durationHours)}
                          </td>

                          <td className="py-1.5 pr-2">
                            {isReadOnly ? (
                              formatNumber(entry.depthBottom)
                            ) : (
                              <NumericInput
                                min={0}
                                value={entry.depthBottom ?? null}
                                aria-label="Bottom depth"
                                aria-invalid={rowIssues.some(
                                  (issue) => issue.field === "depthBottom",
                                )}
                                onChange={(next) =>
                                  updateEntry(entry.id, "depthBottom", next)
                                }
                                className="w-20 rounded border border-[var(--color-rule)] px-2 py-1 text-xs tabular"
                              />
                            )}
                          </td>

                          <td className="py-1.5 pr-2">
                            {isReadOnly ? (
                              formatNumber(entry.depthTop)
                            ) : (
                              <NumericInput
                                min={0}
                                value={entry.depthTop ?? null}
                                aria-label="Top depth"
                                aria-invalid={rowIssues.some(
                                  (issue) => issue.field === "depthTop",
                                )}
                                onChange={(next) =>
                                  updateEntry(entry.id, "depthTop", next)
                                }
                                className="w-20 rounded border border-[var(--color-rule)] px-2 py-1 text-xs tabular"
                              />
                            )}
                          </td>

                          <td className="py-1.5 pr-2">
                            {isReadOnly ? (
                              (phase?.name ?? "-")
                            ) : (
                              <SearchableSelect
                                value={entry.phaseId ?? null}
                                options={phaseOptions}
                                placeholder="Select phase"
                                emptyLabel="No phase"
                                aria-label="Phase"
                                aria-invalid={rowIssues.some(
                                  (issue) => issue.field === "phaseId",
                                )}
                                className="w-52"
                                onChange={(nextPhaseId) => {
                                  updateEntry(entry.id, "phaseId", nextPhaseId);

                                  // Re-derive the weight from the new phase's
                                  // bag size, unless the user already typed
                                  // a weight of their own.
                                  const nextPhase = nextPhaseId
                                    ? phaseById.get(nextPhaseId)
                                    : undefined;

                                  if (!isWeightOverridden) {
                                    updateEntry(
                                      entry.id,
                                      "weightKg",
                                      expectedWeightKg(
                                        entry.bags,
                                        nextPhase ?? null,
                                      ),
                                    );
                                  }
                                }}
                              />
                            )}
                          </td>

                          <td className="py-1.5 pr-2">
                            {isReadOnly ? (
                              /*
                               * Part bags are real: 2.5 bags of gravel
                               * is half a bag. Formatting to 0 decimals
                               * showed it as "3", so the saved log and
                               * the read-only view disagreed, and the
                               * Completion Report inherited the same
                               * error (TC-LOG-507, TC-CR-302).
                               */
                              formatBags(entry.bags)
                            ) : (
                              <NumericInput
                                // Negative bags hit a CHECK constraint
                                // on save (TC-LOG-508).
                                min={0}
                                value={entry.bags ?? null}
                                aria-label="Bags"
                                onChange={(nextBags) => {
                                  updateEntry(entry.id, "bags", nextBags);

                                  if (!isWeightOverridden) {
                                    updateEntry(
                                      entry.id,
                                      "weightKg",
                                      expectedWeightKg(nextBags, phase ?? null),
                                    );
                                  }
                                }}
                                className="w-16 rounded border border-[var(--color-rule)] px-2 py-1 text-xs tabular"
                              />
                            )}
                          </td>

                          <td className="py-1.5 pr-2">
                            {isReadOnly ? (
                              formatNumber(entry.weightKg)
                            ) : (
                              <input
                                type="number"
                                step="0.1"
                                inputMode="decimal"
                                value={entry.weightKg ?? ""}
                                onChange={(event) =>
                                  updateEntry(
                                    entry.id,
                                    "weightKg",
                                    parseNumber(event.target.value),
                                  )
                                }
                                title={
                                  phase?.kgPerBag
                                    ? `${phase.name}: ${phase.kgPerBag} kg per bag`
                                    : undefined
                                }
                                className={`w-24 rounded border px-2 py-1 text-xs ${
                                  isWeightOverridden
                                    ? "border-amber-400 bg-amber-50"
                                    : "border-slate-300"
                                }`}
                              />
                            )}
                          </td>

                          <td className="py-1.5 pr-2">
                            {isReadOnly ? (
                              entry.comment || "-"
                            ) : (
                              <input
                                type="text"
                                /* The column holds 1000; over that the
                                   save failed with a truncation error
                                   (TC-LOG-410). */
                                maxLength={1000}
                                value={entry.comment}
                                onChange={(event) =>
                                  updateEntry(
                                    entry.id,
                                    "comment",
                                    event.target.value,
                                  )
                                }
                                className="w-40 rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            )}
                          </td>

                          {!isReadOnly && (
                            <td className="whitespace-nowrap py-1.5 text-right">
                              <button
                                onClick={() => moveEntry(entry.id, -1)}
                                disabled={index === 0}
                                className="px-1 text-xs text-slate-500 disabled:opacity-30"
                                title="Move up"
                              >
                                ↑
                              </button>

                              <button
                                onClick={() => moveEntry(entry.id, 1)}
                                disabled={index === derivedEntries.length - 1}
                                className="px-1 text-xs text-slate-500 disabled:opacity-30"
                                title="Move down"
                              >
                                ↓
                              </button>

                              <button
                                onClick={() => removeEntry(entry.id)}
                                className="pl-2 text-xs text-red-600 hover:underline"
                              >
                                Remove
                              </button>
                            </td>
                          )}
                        </tr>

                        {/* Messages sit under the row they belong to, so
                            a blocked save points at the offending row. */}
                        {!isReadOnly && rowIssues.length > 0 && (
                          <tr>
                            <td colSpan={12} className="pb-2">
                              <ul className="space-y-0.5">
                                {rowIssues.map((issue, issueIndex) => (
                                  <li
                                    key={issueIndex}
                                    className={`text-[11px] leading-snug ${
                                      issue.severity === "error"
                                        ? "text-[var(--color-danger)]"
                                        : "text-[var(--color-amber)]"
                                    }`}
                                  >
                                    {issue.message}
                                  </li>
                                ))}
                              </ul>
                            </td>
                          </tr>
                        )}
                        </Fragment>
                      );
                    })}
                  </tbody>

                  <tfoot>
                    <tr>
                      <td colSpan={7} className="pt-3 text-xs text-slate-500">
                        Total weight
                      </td>
                      <td className="pt-3 font-semibold text-slate-900">
                        {formatNumber(totalWeightKg)} kg
                      </td>
                      <td />
                      {!isReadOnly && <td />}
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
      <LogCompletionBlankForm
        printRef={blankFormRef}
        holeId={hole?.holeId ?? ""}
        projectId={project?.projectId ?? ""}
        subcontractor={subcontractorName}
        hydrogeologist={hydrogeologistName}
        supervisor={supervisorName}
        phases={phaseNames}
      />
    </div>
  );
}
