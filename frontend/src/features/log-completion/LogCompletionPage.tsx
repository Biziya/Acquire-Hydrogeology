import { useMemo, useRef } from "react";
import { useLogCompletion } from "./hooks/useLogCompletion";
import { useReference } from "#shared/hooks/useReference.ts";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";

import { PageActions } from "#shared/ui/PageActions.tsx";
import { PageStates } from "#shared/ui/PageStates.tsx";
import { useUnsavedChanges } from "#shared/hooks/useUnsavedChanges.ts";
import { validateLogEntries } from "./utils/logCompletionValidation";
import { StatusBanner } from "#shared/ui/StatusBanner.tsx";
import { employeeNameById } from "#shared/utils/employeeName.ts";
import { useReactToPrint } from "react-to-print";
import { Button } from "#shared/ui/Button.tsx";
import { LogCompletionBlankForm } from "./components/LogCompletionBlankForm";
import { LogCompletionHeader } from "./components/LogCompletionHeader";
import { LogCompletionEntriesTable } from "./components/LogCompletionEntriesTable";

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
    () => new Map(completionPhases.map((phase) => [phase.id, phase])),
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
      completionPhases.map((phase) => ({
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
        .map((phase) => String(phase.name ?? ""))
        .filter((name: string) => name !== ""),
    [completionPhases],
  );

  const totalWeightKg = derivedEntries.reduce(
    (total, entry) => total + (entry.weightKg ?? 0),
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
          <LogCompletionHeader
            activeLog={activeLog}
            subcontractorName={subcontractorName}
            hydrogeologistName={hydrogeologistName}
            supervisorName={supervisorName}
            isReadOnly={isReadOnly}
            updateStartDateTime={updateStartDateTime}
          />

          <LogCompletionEntriesTable
            derivedEntries={derivedEntries}
            isReadOnly={isReadOnly}
            phaseById={phaseById}
            phaseOptions={phaseOptions}
            issuesById={logValidation.issuesById}
            totalWeightKg={totalWeightKg}
            addEntry={addEntry}
            updateEntry={updateEntry}
            moveEntry={moveEntry}
            removeEntry={removeEntry}
          />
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
