import { LocalizedText } from "../i18n/LocalizedText";
import { useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { useReactToPrint } from "react-to-print";

import { useTubingInstruction } from "../hooks/useTubingInstruction";
import { useSelectedHoleStore } from "../store/useSelectedDrillholeStore";
import { useHoleIdInUrl } from "../hooks/useHoleIdInUrl";
import { useSaveStatus } from "../hooks/useSaveStatus";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges";
import { Button } from "../components/ui/Button";
import { StatusBanner } from "../components/ui/StatusBanner";
import { useReference } from "../hooks/useReference";
import { deriveScreenDepths } from "../utils/deriveScreenDepths";
import { requestedDrillingDepth, tubingDepthExceedsInstruction } from "../utils/instructionDepth.ts";

import { TubingInstructionReportView } from "../components/tubing-instruction/TubingInstructionReportView";
import { TubingIntervalEditor } from "../components/tubing-instruction/TubingIntervalEditor";
import { mapTubingInstructionToReport } from "../mappers/mapTubingInstructionToReport";
import { isReamingApplicable } from "../utils/reamingVisibility.ts";
import { TubingSectionTotals } from "../components/tubing-instruction/TubingSectionTotals";
import { TubingComponentSummary } from "../components/tubing-instruction/TubingComponentSummary";
import { bottomClearance, isBottomClearanceBelowMinimum } from "../utils/tubingWarnings.ts";
import { useTranslation } from "../i18n/useTranslation.ts";
import { tubingFeedbackLabels } from "../i18n/tubingFeedbackLabels.ts";
import { TubingPrintSummaryPages } from "../components/tubing-instruction/TubingPrintSummaryPages.tsx";

export function TubingInstructionPage() {
  const { locale } = useTranslation();
  const printRef = useRef<HTMLDivElement>(null);

  const project = useSelectedHoleStore((state) => state.project);
  const hole = useSelectedHoleStore((state) => state.hole);

  // The URL carried a hole id that the page never read (see the hook).
  useHoleIdInUrl(hole?.holeId, "tubing-instruction");
  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);
  const instructionDepth = requestedDrillingDepth(generalInfo);

  const {
    subcontractors,
    employees,
    rigs,
    threadTypes,
    gravelSizes,
    casingEquipments,
    screenMaterials,
    tubingSizes,
    casingLengths,
    suppliers,

    isSubcontractorsLoading,
    isEmployeesLoading,
    isRigsLoading,
    isThreadTypesLoading,
    isGravelSizesLoading,

    subcontractorsError,
    employeesError,
    rigsError,
    threadTypesError,
    gravelSizesError,
  } = useReference();

  const {
    activeTubingInstruction,

    isEditing,
    isLoading,
    isSaving,
    error,

    tubingInstruction,
    editableTubingInstruction,

    startEditing,
    startNewTubingInstruction,
    cancelEditing,
    saveEditing,
    updateReportField,

    setIntervals,
  } = useTubingInstruction(hole?.holeId);

  // Existing sheets start read-only. The user must explicitly click Edit.

  const { status, runSave, clearStatus } = useSaveStatus({
    successMessage: "Tubing instruction saved.",
  });

  /*
   * Compared by value: the editor replaces interval objects on every
   * keystroke, so identity would always report a change.
   */
  const hasUnsavedChanges =
    isEditing &&
    JSON.stringify(editableTubingInstruction) !==
      JSON.stringify(tubingInstruction);

  useUnsavedChanges({
    isDirty: hasUnsavedChanges,
    message:
      "The tubing instruction has unsaved changes. Leave the page and lose them?",
  });

  // The rejection is caught here, so a failed save reports itself
  // rather than escaping as an unhandled promise.
  async function handleSave() {
    if (validationErrors.length > 0) return;

    await runSave(() => saveEditing(instructionDepth));
  }

  function handleCancel() {
    clearStatus();
    cancelEditing();
  }

  const validationErrors = useMemo(() => {
    const errors: string[] = [];
    const instruction = activeTubingInstruction;
    const allocatedCentralizers = generalInfo?.numberOfCentraliser ?? null;

    if (!instruction) {
      return errors;
    }

    // Compare against the instruction depth, never the realised collar depth.
    if (
      tubingDepthExceedsInstruction(
        instruction.tubingBottomDepth,
        instructionDepth,
      )
    ) {
      errors.push(
        `Tubing bottom depth (${instruction.tubingBottomDepth} m) cannot be ` +
          `deeper than the requested drilling depth (${instructionDepth} m).`,
      );
    }

    // Without this the diagram falls back to the total interval length and
    // the string always fills the borehole regardless of the real depth.
    if (
      instruction.intervals.length > 0 &&
      (instruction.tubingBottomDepth === null ||
        instruction.tubingBottomDepth <= 0)
    ) {
      errors.push(
        "Tubing bottom depth is required once intervals have been added.",
      );
    }

    // Sequence drives the derived screen depths and the diagram's stacking
    // order, so a duplicate silently corrupts both.
    const sequences = instruction.intervals.map((row) => row.sequence);

    if (new Set(sequences).size !== sequences.length) {
      errors.push("Interval sequence numbers must be unique.");
    }

    const usedCentralizers = instruction.intervals.filter(
      (interval) => interval.hasCentralizer,
    ).length;

    if (
      allocatedCentralizers !== null &&
      usedCentralizers > allocatedCentralizers
    ) {
      errors.push(
        `${usedCentralizers} intervals are marked with a centralizer, but ` +
          `General Info allocates ${allocatedCentralizers}.`,
      );
    }

    return errors;
  }, [activeTubingInstruction, generalInfo, instructionDepth]);

  const requiresTubingBottomDepth = (activeTubingInstruction?.intervals.length ?? 0) > 0;
  const tubingBottomDepth = activeTubingInstruction?.tubingBottomDepth ?? null;
  const missingTubingBottomDepth =
    requiresTubingBottomDepth &&
    (tubingBottomDepth === null ||
      !Number.isFinite(tubingBottomDepth) ||
      tubingBottomDepth <= 0);
  const tubingBottomExceedsHole = tubingDepthExceedsInstruction(
    tubingBottomDepth,
    instructionDepth,
  );
  const tubingBottomIsInvalid =
    missingTubingBottomDepth || tubingBottomExceedsHole;
  // The proposed minimum clearance is guidance, NOT a blocker: the
  // user explicitly needs a 170 m string to meet a 170 m drawing bottom.
  const clearanceM = bottomClearance(instructionDepth, tubingBottomDepth);
  const showClearanceWarning = isBottomClearanceBelowMinimum(clearanceM);

  const tubingBottomErrorMessage = missingTubingBottomDepth
    ? "Required: enter a tubing bottom depth greater than 0 m."
    : tubingBottomExceedsHole
      ? `Tubing bottom depth cannot exceed the requested drilling depth (${instructionDepth} m).`
      : null;

  const subContractor =
    subcontractors.find((item) => item.id === generalInfo?.subContractorId) ??
    null;

  const hydrogeologist =
    employees.find((item) => item.id === generalInfo?.hydrogeologistId) ?? null;

  const supervisor =
    employees.find((item) => item.id === generalInfo?.supervisorId) ?? null;

  const rig = rigs.find((item) => item.id === generalInfo?.rigId) ?? null;

  const threadType =
    threadTypes.find((item) => item.id === generalInfo?.threadType) ?? null;

  const gravelSize =
    gravelSizes.find((item) => item.id === generalInfo?.gravelSizeId) ?? null;

  const reportData = useMemo(() => {
    if (!activeTubingInstruction || !project || !hole || !generalInfo) {
      return null;
    }

    return mapTubingInstructionToReport({
      tubingInstruction: activeTubingInstruction,
      project,
      drillHole: hole,
      generalInfo,
      subContractor,
      hydrogeologist,
      supervisor,
      rig,
      threadType,
      gravelSize,
      screenMaterials,
      tubingSizes,
    });
  }, [
    activeTubingInstruction,
    project,
    hole,
    generalInfo,
    subContractor,
    hydrogeologist,
    supervisor,
    rig,
    threadType,
    gravelSize,
  ]);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Tubing Instruction - ${
      activeTubingInstruction?.drillHoleId ?? hole?.holeId ?? "Report"
    }`,
  });

  const isReferenceLoading = [
    isSubcontractorsLoading,
    isEmployeesLoading,
    isRigsLoading,
    isThreadTypesLoading,
    isGravelSizesLoading,
  ].some(Boolean);

  const referenceError = [
    subcontractorsError,
    employeesError,
    rigsError,
    threadTypesError,
    gravelSizesError,
  ].find(Boolean);

  if (!project || !hole || !generalInfo) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-amber-900">
            <LocalizedText messageKey="ui.noDrillholeSelected" /></h1>

          <p className="mt-2 text-sm text-amber-700">
            <LocalizedText messageKey="ui.selectAndApplyADrillholeFromThe2" /></p>

          <Link
            to="/general-info"
            className="
              mt-4 inline-flex rounded-lg bg-slate-900 px-4 py-2
              text-sm font-semibold text-white shadow-sm
              hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="generalInfo.goToGeneralInfo" /></Link>
        </div>
      </div>
    );
  }

  if (isLoading || isReferenceLoading) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-6 text-center text-sm font-medium text-blue-700">
          Loading tubing instruction for {hole.holeId}...
        </div>
      </div>
    );
  }

  if (error || referenceError) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-red-900">
            <LocalizedText messageKey="ui.unableToLoadTubingInstruction" /></h1>

          <p className="mt-2 text-sm text-red-700">{error}</p>

          <Link
            to="/general-info"
            className="
              mt-4 inline-flex rounded-lg bg-slate-900 px-4 py-2
              text-sm font-semibold text-white shadow-sm
              hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="ui.backToGeneralInfo" /></Link>
        </div>
      </div>
    );
  }

  if (!activeTubingInstruction) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">
            No tubing instruction for {hole.holeId} yet
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            <LocalizedText messageKey="ui.startABlankSheetItIsSaved2" /></p>

          <button
            onClick={() => {
              const screenMaterialName =
                screenMaterials.find(
                  (item) => item.id === generalInfo?.screenMaterialId,
                )?.name ?? null;

              startNewTubingInstruction(
                generalInfo,
                screenMaterialName,
                instructionDepth,
              );
            }}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <LocalizedText messageKey="ui.startANewTubingInstruction" /></button>
        </div>
      </div>
    );
  }

  if (!reportData) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm font-medium text-red-700">
          <LocalizedText messageKey="ui.unableToPrepareTheTubingInstructionReport" /></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            <LocalizedText messageKey="ui.tubingInstruction" /></h1>

          <p className="text-sm text-slate-500">
            View tubing instruction and edit tubing intervals for{" "}
            <span className="font-semibold text-slate-700">{hole.holeId}</span>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <Link
            to="/general-info"
            className="
              rounded-lg bg-slate-200 px-4 py-2 text-sm
              font-semibold text-slate-700 shadow-sm
              hover:bg-slate-300
            "
          >
            <LocalizedText messageKey="ui.backToGeneralInfo" /></Link>
          <Link
            to={`/drilling-instruction/${hole.holeId}`}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <LocalizedText messageKey="ui.drillingInstruction" /></Link>
          {/*
            Only where the hole is actually reamed. An unreamed hole
            has no reaming sheet - the page itself now refuses to draw
            one - so offering the button just leads to a dead end.
            Same helper as the sidebar and General Info, so all three
            agree.
          */}
          {isReamingApplicable(generalInfo?.isReaming) && (
            <Link
              to={`/reaming-instruction/${hole.holeId}`}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
            >
              <LocalizedText messageKey="ui.reamingInstruction" /></Link>
          )}

          <Link
            to={`/completion-instruction/${hole.holeId}`}
            className="rounded-lg bg-slate-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-700"
          >
            <LocalizedText messageKey="ui.completionInstruction" /></Link>
          {validationErrors.length > 0 && (
            <ul className="mb-3 space-y-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {validationErrors.map((message) => (
                <li key={message}>
                  {message.startsWith("Tubing bottom depth") ? (
                    <a
                      href="#tubing-bottom-depth"
                      className="font-medium underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                    >
                      {message} — Go to field
                    </a>
                  ) : (
                    message
                  )}
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={handlePrint}
            disabled={isSaving || validationErrors.length > 0}
            className="
              rounded-lg bg-blue-600 px-4 py-2 text-sm
              font-semibold text-white shadow-sm
              hover:bg-blue-700
              disabled:cursor-not-allowed disabled:bg-blue-300
            "
          >
            <LocalizedText messageKey="action.print" /></button>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,auto)_460px] items-start gap-6 print:block">
        {/*
          The printable root. This used to be a second, hidden copy of
          the sheet parked off-screen; printing the sheet that is
          actually on screen is what the Completion page does, and it
          removes a whole duplicate render that could drift out of step
          with the one the user is looking at.
        */}
        <div ref={printRef}>
          <TubingInstructionReportView
            data={reportData}
            casingEquipments={casingEquipments}
          />
          <TubingPrintSummaryPages
            report={reportData}
            casingEquipments={casingEquipments}
            generalInfo={generalInfo}
            suppliers={suppliers}
            screenMaterials={screenMaterials}
            subPurpose={hole?.subPurpose ?? null}
          />
        </div>

        <div className="sticky top-6 max-h-[calc(100vh-48px)] space-y-2 overflow-auto print:hidden">
          {/*
            Beside the sheet, not on it. The printed sheet is a fixed
            A4 box with its footer pinned to the bottom, so there is
            no room on it for seven more lines - they were clipped and
            drew over the footer. Here the column scrolls.
          */}
          <TubingSectionTotals
            intervals={
              (editableTubingInstruction ?? tubingInstruction)?.intervals ?? []
            }
            casingEquipments={casingEquipments}
            tubingBottomDepth={reportData?.diagram?.tubingBottomDepth ?? null}
            subPurpose={hole?.subPurpose ?? null}
          />

          <TubingComponentSummary
            intervals={activeTubingInstruction.intervals}
            casingEquipments={casingEquipments}
            generalInfo={generalInfo}
            suppliers={suppliers}
            screenMaterials={screenMaterials}
          />

          <div className="flex flex-wrap items-center gap-2">
            {isEditing ? (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSave}
                  disabled={
                    isSaving ||
                    validationErrors.length > 0 ||
                    !hasUnsavedChanges
                  }
                >
                  {isSaving ? "Saving…" : "Save"}
                </Button>

                <Button
                  variant="quiet"
                  size="sm"
                  onClick={handleCancel}
                  disabled={isSaving}
                >
                  <LocalizedText messageKey="action.cancel" /></Button>

                {hasUnsavedChanges && (
                  <span className="text-[11px] text-[var(--color-amber)]">
                    <LocalizedText messageKey="ui.unsavedChanges" /></span>
                )}
              </>
            ) : (
              /*
               * Once Cancel actually takes effect there has to be a way
               * back in, or the sheet is stranded read-only until the
               * page is reloaded.
               */
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  clearStatus();
                  startEditing();
                }}
                disabled={!activeTubingInstruction}
              >
                <LocalizedText messageKey="action.edit" /></Button>
            )}
          </div>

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
          {/* All editing controls are disabled until Edit is clicked. */}
          <fieldset disabled={!isEditing || isSaving} className="contents">
          <div
            className={`rounded-xl border bg-white p-4 shadow-sm ${
              tubingBottomIsInvalid
                ? "border-red-500 ring-1 ring-red-200"
                : "border-slate-200"
            }`}
          >
            <label
              htmlFor="tubing-bottom-depth"
              className={`mb-1 block text-sm font-semibold ${
                tubingBottomIsInvalid ? "text-red-700" : "text-slate-900"
              }`}
            >
              <LocalizedText messageKey="ui.tubingBottomM" />
              {missingTubingBottomDepth && <span aria-hidden="true"> *</span>}
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <input
                  id="tubing-bottom-depth"
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  min="0"
                  aria-invalid={tubingBottomIsInvalid}
                  aria-required={requiresTubingBottomDepth}
                  aria-describedby={
                    tubingBottomIsInvalid ? "tubing-bottom-depth-error" : undefined
                  }
                  value={tubingBottomDepth ?? ""}
                  onChange={(event) => {
                    const raw = event.target.value.trim();
                    const parsed = raw === "" ? null : Number(raw);

                    updateReportField(
                      "tubingBottomDepth",
                      raw === "" || !Number.isFinite(parsed) ? null : parsed,
                    );
                  }}
                  className={`mt-1 w-full rounded-lg border px-2 py-1.5 text-sm outline-none focus:ring-2 ${
                    tubingBottomIsInvalid
                      ? "border-red-500 bg-red-50 text-red-900 focus:border-red-600 focus:ring-red-200"
                      : "border-slate-300 focus:border-blue-500 focus:ring-blue-100"
                  }`}
                />
                {tubingBottomErrorMessage && (
                  <p
                    id="tubing-bottom-depth-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-red-700"
                  >
                    {tubingBottomErrorMessage}
                  </p>
                )}
                {showClearanceWarning && (
                  <p role="status" className="mt-2 text-xs font-semibold text-red-700">
                    {tubingFeedbackLabels[locale].bottomClearanceWarning(
                      clearanceM?.toFixed(2) ?? "—",
                    )}
                  </p>
                )}
              </div>

              {/* <div className="col-span-2">
                <label className="text-xs font-medium text-slate-500">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={activeTubingInstruction.description ?? ""}
                  onChange={(event) =>
                    updateReportField("description", event.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                />
              </div> */}
            </div>
          </div>

          <TubingIntervalEditor
            rows={activeTubingInstruction.intervals}
            onChange={(rows) => {
              setIntervals(rows);

              const { screenTopDepth, screenBottomDepth } = deriveScreenDepths(
                rows,
                casingEquipments,
                activeTubingInstruction.tubingBottomDepth,
              );

              updateReportField("screenTopDepth", screenTopDepth);
              updateReportField("screenBottomDepth", screenBottomDepth);
            }}
            casingEquipments={casingEquipments}
            drillHoleId={activeTubingInstruction.drillHoleId}
            allocatedCentralizers={generalInfo?.numberOfCentraliser ?? null}
            upperCasingDn={generalInfo?.nominalDiameterUpperCasing ?? null}
            lowerCasingDn={generalInfo?.nominalDiameterLowerCasing ?? null}
            hasReducer={generalInfo?.isCrossoverReducer}
            tubingSizes={tubingSizes}
            casingLengths={casingLengths}
            /*
             * The length table names its supplier in free text while
             * the hole stores an id, so the name is looked up here and
             * matched on. A hole with no supplier set gets every
             * length rather than none.
             */
            casingSupplierName={
              suppliers.find(
                (item) => item.id === generalInfo?.upperCasingSupplierId,
              )?.name ?? null
            }
            screenSupplierName={
              suppliers.find(
                (item) => item.id === generalInfo?.screenSupplierId,
              )?.name ?? null
            }
            bottomCapSupplierName={
              suppliers.find((item) => item.id === generalInfo?.bottomCapSupplierId)?.name ?? null
            }
            headCapSupplierName={
              suppliers.find((item) => item.id === generalInfo?.headCapSupplierId)?.name ?? null
            }
          />
          </fieldset>
        </div>
      </div>

    </div>
  );
}
