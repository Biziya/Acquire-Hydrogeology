import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useRef, useState, useEffect, useMemo } from "react";
import { useReactToPrint } from "react-to-print";

import { DrillholeSelector } from "../components/helper/DrillholeSelector";
import { ProjectInfoCard } from "../components/general-info/cards/ProjectInfoCard";
import { GeneralInfoPrintView } from "../components/general-info/GeneralInfoPrintView";
import { GeneralInfoCards } from "../components/general-info/GeneralInfoCards";

import { Button, ButtonLink } from "#shared/ui/Button.tsx";
import { StatusBanner, EmptyState } from "#shared/ui/StatusBanner.tsx";

import { useReference } from "#shared/hooks/useReference.ts";
import { useGeneralInfo } from "../hooks/useGeneralInfo";
import { useSaveStatus } from "#shared/hooks/useSaveStatus.ts";
import { useUnsavedChanges } from "#shared/hooks/useUnsavedChanges.ts";

import {
  validateGeneralInfo,
  blocksSave,
  summariseIssues,
} from "../utils/generalInfoValidation";

import { visibleInstructionSheets } from "#shared/utils/reamingVisibility.ts";

import type { Drillhole, Project } from "#shared/types/common.types.ts";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";
import { holePurposeText, holeStartDateText } from "../utils/holeHeading.ts";

/** The four sheets this record feeds, in the order the work happens. */
const INSTRUCTION_SHEETS = [
  { slug: "drilling-instruction", label: "Drilling" },
  { slug: "reaming-instruction", label: "Reaming" },
  { slug: "tubing-instruction", label: "Tubing" },
  { slug: "completion-instruction", label: "Completion" },
] as const;

const INSTRUCTION_TAB_COLORS: Record<
  (typeof INSTRUCTION_SHEETS)[number]["slug"],
  string
> = {
  "drilling-instruction": "!bg-blue-600 !text-white hover:!bg-blue-700",
  "reaming-instruction": "!bg-green-600 !text-white hover:!bg-green-700",
  "tubing-instruction": "!bg-cyan-600 !text-white hover:!bg-cyan-700",
  "completion-instruction": "!bg-slate-600 !text-white hover:!bg-slate-700",
};

export function GeneralInfoPage() {
  const { t } = useTranslation();
  const storedProject = useSelectedHoleStore((state) => state.project);
  const storedDrillhole = useSelectedHoleStore((state) => state.hole);
  const storedGeneralInfo = useSelectedHoleStore((state) => state.generalInfo);
  const setSelection = useSelectedHoleStore((state) => state.setSelection);
  const updateStoredGeneralInfo = useSelectedHoleStore(
    (state) => state.updateGeneralInfo,
  );

  const storedHoleKey =
    storedProject && storedDrillhole
      ? `${storedProject.projectId}::${storedDrillhole.holeId}`
      : "";

  const [pendingHoleKey, setPendingHoleKey] = useState(storedHoleKey);

  useEffect(() => {
    setPendingHoleKey(storedHoleKey);
  }, [storedHoleKey]);

  const appliedHole =
    storedProject && storedDrillhole
      ? { project: storedProject, hole: storedDrillhole }
      : null;

  const hasSelectedHole = appliedHole !== null && storedGeneralInfo !== null;

  const {
    projects,
    clients,
    subcontractors,
    employees,
    threadTypes,
    screenMaterials,
    screenSlots,
    clayPlugTypes,
    gravelSizes,
    suppliers,
    diameters,
    drillingDiameters,
    tubingSizes,
    rigs,

    isProjectsLoading,
    isReferenceLoading,

    projectsError,
    referenceError,
    reloadProjects,
  } = useReference();

  const {
    generalInfo,
    editableGeneralInfo,
    isEditing,
    loadGeneralInfo,
    startEditing,
    cancelEditing,
    saveEditing,
    updateField,
  } = useGeneralInfo(storedGeneralInfo);

  const { status, isSaving, runSave, clearStatus } = useSaveStatus({
    successMessage: "General info saved.",
  });

  const printRef = useRef<HTMLDivElement>(null);

  /*
   * Leaving the page mid-edit used to discard everything without a word
   * (TC-GEN-109 covers the hole selector; this covers the sidebar).
   */
  useUnsavedChanges({
    isDirty: isEditing,
    message:
      "This drillhole record has unsaved changes. Leave the page and lose them?",
  });

  /* The hole's purpose implies the shape of its casing string. */
  const subPurpose = appliedHole?.hole.subPurpose ?? null;

  /*
   * An unreamed hole has no reaming sheet, so it gets no button to one.
   * The sheet itself now refuses to draw for such a hole; dropping the
   * button as well means the dead end is never offered in the first
   * place.
   *
   * Read from the stored record rather than from the in-progress edit:
   * the page behind the button reads the store too, so filtering on an
   * unsaved tick would offer a sheet that then says there is no
   * reaming - and hide one that is still there.
   */
  const instructionSheets = visibleInstructionSheets(
    INSTRUCTION_SHEETS,
    storedGeneralInfo?.isReaming,
  );

  /*
   * Validation runs on every keystroke in edit mode so the Save button
   * can say up front that it is blocked, rather than letting the click
   * fail silently against the database (TC-GEN-308, TC-GEN-309).
   */
  /*
   * The hole's final depth, from the view. The depth checks used to
   * read it off the sheet, which no longer carries it.
   */
  const maxDepth = appliedHole?.hole.maxDepth ?? null;

  const issues = useMemo(
    () =>
      isEditing
        ? validateGeneralInfo(editableGeneralInfo, subPurpose, maxDepth)
        : [],
    // The purpose and the depth themselves, not the hole: the
    // applied-hole object is rebuilt every render and would re-run
    // this each time.
    [isEditing, editableGeneralInfo, subPurpose, maxDepth],
  );

  const isBlocked = blocksSave(issues);
  const errors = issues.filter((issue) => issue.severity === "error");
  const warnings = issues.filter((issue) => issue.severity === "warning");

  async function handleApplyHole(project: Project, hole: Drillhole) {
    clearStatus();

    try {
      const data = await loadGeneralInfo(hole.holeId, project.projectId);
      setSelection(project, hole, data);
    } catch (error) {
      console.error("Failed to load General Info:", error);
    }
  }

  async function handleSave() {
    if (isBlocked) return;

    // runSave catches the rejection, so a failed save leaves the edits
    // on screen with a message instead of an unhandled promise.
    const didSave = await runSave(async () => {
      const savedData = await saveEditing();

      if (savedData && storedProject && storedDrillhole) {
        updateStoredGeneralInfo(savedData);
      }

      return savedData;
    });

    return didSave;
  }

  function handleCancel() {
    clearStatus();
    cancelEditing();
  }

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: appliedHole
      ? `General Info - ${appliedHole.hole.holeId}`
      : "General Info",
  });

  // Every lookup list arrives in one request, so there is one flag and
  // one error rather than nine identical copies of each.
  const isLoading = isReferenceLoading;
  const activeGeneralInfo = isEditing ? editableGeneralInfo : generalInfo;

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      {/*
        A sticky command bar rather than a block of coloured buttons.
        While editing it carries an amber rail, which is the only place
        the page changes colour — that is what tells you the record is
        open for changes.
      */}
      <header
        className={`
          sticky top-0 z-10 border-b bg-[var(--color-sheet)]/95 backdrop-blur
          print:hidden
          ${
            isEditing
              ? "border-[var(--color-amber)] shadow-[inset_0_3px_0_0_var(--color-amber)]"
              : "border-[var(--color-rule)]"
          }
        `}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold leading-none text-[var(--color-ink)]">
              <LocalizedText messageKey="ui.drillholeRecord" />
            </h1>

            <p className="mt-1.5 text-[12px] leading-none text-[var(--color-ink-muted)]">
              {isEditing
                ? "Editing. Changes are not saved until you save them."
                : "The master specification every instruction sheet reads from."}
            </p>
          </div>

          {hasSelectedHole && (
            <div className="flex flex-wrap items-center gap-2">
              {isEditing ? (
                <>
                  <Button
                    variant="primary"
                    onClick={handleSave}
                    disabled={isSaving || isBlocked}
                    title={isBlocked ? summariseIssues(issues) : undefined}
                  >
                    {isSaving ? "Saving…" : "Save changes"}
                  </Button>

                  <Button
                    variant="quiet"
                    onClick={handleCancel}
                    disabled={isSaving}
                  >
                    <LocalizedText messageKey="action.cancel" />
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="secondary"
                    onClick={startEditing}
                    disabled={isLoading}
                  >
                    <LocalizedText messageKey="action.edit" />
                  </Button>

                  <Button variant="quiet" onClick={handlePrint}>
                    <LocalizedText messageKey="action.print" />
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6">
        {isLoading && (
          <StatusBanner tone="info">
            <LocalizedText messageKey="ui.loadingReferenceLists" />
          </StatusBanner>
        )}

        {referenceError && (
          <StatusBanner tone="error">{referenceError}</StatusBanner>
        )}

        {status.kind === "saved" && (
          <StatusBanner tone="success">{status.message}</StatusBanner>
        )}

        {status.kind === "error" && (
          <StatusBanner
            tone="error"
            action={{ label: "Try again", onClick: () => void handleSave() }}
          >
            {status.message}
          </StatusBanner>
        )}

        {isBlocked && (
          <StatusBanner tone="error">
            <ul className="list-disc space-y-1 pl-5">
              {errors.map((issue, index) => (
                <li key={`${issue.field}-${index}`}>{issue.message}</li>
              ))}
            </ul>
          </StatusBanner>
        )}

        {!isBlocked && warnings.length > 0 && (
          <StatusBanner tone="warning">
            <ul className="list-disc space-y-1 pl-5">
              {warnings.map((issue, index) => (
                <li key={`${issue.field}-${index}`}>{issue.message}</li>
              ))}
            </ul>
          </StatusBanner>
        )}

        <DrillholeSelector
          projects={projects}
          selectedHoleKey={pendingHoleKey}
          isProjectsLoading={isProjectsLoading}
          isEditing={isEditing}
          projectsError={projectsError}
          onChangeHole={setPendingHoleKey}
          onApplyHole={handleApplyHole}
          onReloadProjects={reloadProjects}
        />

        {hasSelectedHole ? (
          <div className="space-y-3">
            {/* Navigation follows the hole selector so users choose a hole first. */}
            <nav
              aria-label={t("ui.instructionSheets")}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] px-4 py-3 print:hidden"
            >
              <span className="mr-1 text-xs font-medium text-[var(--color-ink-muted)]">
                <LocalizedText messageKey="ui.instructionSheets" />
              </span>

              {instructionSheets.map((sheet) => (
                <ButtonLink
                  key={sheet.slug}
                  size="md"
                  variant="quiet"
                  className={`!text-base !font-bold ${INSTRUCTION_TAB_COLORS[sheet.slug]}`}
                  to={`/${sheet.slug}/${appliedHole.hole.holeId}`}
                >
                  {sheet.label}
                </ButtonLink>
              ))}
            </nav>

            <ProjectInfoCard
              projectId={appliedHole.project.projectId ?? ""}
              holeId={appliedHole.hole.holeId ?? ""}
              wellStatus={appliedHole.hole.holeStatus}
              holeType={appliedHole.hole.holePurpose ?? ""}
              /*
               * Both halves of what the hole is for: "Technology —
               * Injector". This read subPurpose alone, so a hole whose
               * type was recorded but whose sub-purpose was not showed
               * nothing here.
               */
              purpose={holePurposeText(appliedHole.hole)}
              /*
               * The hole's start date from the view. This was a
               * hardcoded empty string, left from when the project
               * carried a date of its own.
               */
              date={holeStartDateText(appliedHole.hole)}
              /*
               * The view names the grid in two columns. CoordinateSet
               * is the more specific of the two and is what the sheet
               * used to show, with Grid behind it when it is blank.
               */
              coordinateSystem={
                appliedHole.hole.coordinateSet || appliedHole.hole.grid || ""
              }
              x={appliedHole.hole.x?.toString() ?? ""}
              y={appliedHole.hole.y?.toString() ?? ""}
              z={appliedHole.hole.z?.toString() ?? ""}
              /*
               * From the view, not the sheet. The Final Depth
               * Instruction row on Drilling / Coring is gone; this is
               * the one place the hole's depth is shown.
               */
              finalDepthM={maxDepth}
              isHoleTypesLoading={isProjectsLoading}
            />

            {/*
              Says what the asterisks mean. Only while editing, which
              is the only time they are drawn.
            */}
            {isEditing && (
              <p className="text-[11px] text-[var(--color-ink-faint)] print:hidden">
                <span className="text-[var(--color-danger)]">*</span> marks a
                field the sheet cannot be saved without.
              </p>
            )}

            <GeneralInfoCards
              holeSubPurpose={appliedHole?.hole.subPurpose}
              generalInfo={activeGeneralInfo}
              isEditing={isEditing}
              invalidFields={
                new Set(
                  issues
                    .filter((issue) => issue.severity === "error")
                    .map((issue) => issue.field),
                )
              }
              clients={clients}
              subcontractors={subcontractors}
              employees={employees}
              rigs={rigs}
              drillingDiameters={drillingDiameters}
              tubingSizes={tubingSizes}
              threadTypes={threadTypes}
              screenMaterials={screenMaterials}
              screenSlots={screenSlots}
              clayPlugTypes={clayPlugTypes}
              gravelSizes={gravelSizes}
              suppliers={suppliers}
              isClientsLoading={isReferenceLoading}
              isDiametersLoading={isReferenceLoading}
              isThreadTypesLoading={isReferenceLoading}
              isScreenMaterialsLoading={isReferenceLoading}
              isScreenSlotsLoading={isReferenceLoading}
              isClayPlugTypesLoading={isReferenceLoading}
              isGravelSizesLoading={isReferenceLoading}
              isSuppliersLoading={isReferenceLoading}
              updateField={updateField}
            />
          </div>
        ) : (
          <EmptyState title={t("ui.noDrillholeApplied")}>
            <LocalizedText messageKey="ui.pickAHoleAboveAndChooseApply" />
          </EmptyState>
        )}
      </div>

      {/* Hidden print sheet */}
      <div className="fixed left-[-9999px] top-0">
        <GeneralInfoPrintView
          printRef={printRef}
          generalInfo={editableGeneralInfo}
          project={appliedHole?.project}
          hole={appliedHole?.hole}
          clients={clients}
          subcontractors={subcontractors}
          employees={employees}
          rigs={rigs}
          diameters={diameters}
          threadTypes={threadTypes}
          screenMaterials={screenMaterials}
          screenSlots={screenSlots}
          clayPlugTypes={clayPlugTypes}
          gravelSizes={gravelSizes}
        />
      </div>
    </div>
  );
}
