import { fetchReferenceRows } from "../api/referenceTable.api";
import { mapFillingMaterialSpecs, SUPPORTED_FILLING_MATERIALS, type FillingMaterialSpecMap } from "../utils/fillingMaterialSpecs";
import { LocalizedText } from "../i18n/LocalizedText";
import { useTranslation } from "../i18n/useTranslation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReactToPrint } from "react-to-print";

import { useCompletionInstruction } from "../hooks/useCompletionInstruction";
import { useTubingInstruction } from "../hooks/useTubingInstruction";
import { useReference } from "../hooks/useReference";

import { useSelectedHoleStore } from "../store/useSelectedDrillholeStore";
import { useHoleIdInUrl } from "../hooks/useHoleIdInUrl";

import { mapCompletionInstructionToReport } from "../mappers/mapCompletionInstructionToReport";

import { CompletionInstructionReportView } from "../components/completion-instruction/CompletionInstructionReportView";
import { CompletionMaterialEditor } from "../components/completion-instruction/CompletionMaterialEditor";
import { Button } from "../components/ui/Button";
import { StatusBanner } from "../components/ui/StatusBanner";
import { useSaveStatus } from "../hooks/useSaveStatus";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges";
import { validateIntervals } from "../utils/intervalValidation";
import { useCaliper } from "../hooks/useCaliper";
import { isReamingApplicable } from "../utils/reamingVisibility.ts";

export function CompletionInstructionPage() {
  const { t } = useTranslation();
  const printRef = useRef<HTMLDivElement>(null);

  const [materialSpecs, setMaterialSpecs] = useState<FillingMaterialSpecMap>({});
  const [materialSpecError, setMaterialSpecError] = useState<string | null>(null);
  const [materialSpecLoading, setMaterialSpecLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setMaterialSpecLoading(true);
    fetchReferenceRows("filling-materials")
      .then((rows) => {
        if (cancelled) return;
        const specs = mapFillingMaterialSpecs(rows);
        const missing = SUPPORTED_FILLING_MATERIALS.filter((type) => !specs[type]);
        if (missing.length) {
          setMaterialSpecError(`Reference Table has missing/invalid filling material specifications: ${missing.join(", ")}.`);
          return;
        }
        setMaterialSpecs(specs);
        setMaterialSpecError(null);
      })
      .catch(() => {
        if (!cancelled) setMaterialSpecError("Unable to load filling material properties from Reference Tables.");
      })
      .finally(() => { if (!cancelled) setMaterialSpecLoading(false); });
    return () => { cancelled = true; };
  }, []);


  /*
   * Shared drillhole selection.
   */
  const project = useSelectedHoleStore((state) => state.project);

  const hole = useSelectedHoleStore((state) => state.hole);

  // The URL carried a hole id that the page never read (see the hook).
  useHoleIdInUrl(hole?.holeId, "completion-instruction");

  /*
   * The hole's caliper log. The material tables' Caliper column is the
   * volume the hole actually had over each interval, so without an
   * import there is nothing to put there and the column stays blank.
   */
  const { rows: caliperRows } = useCaliper({}, hole?.holeId);

  const caliperReadings = useMemo(
    () =>
      caliperRows
        .filter(
          (row): row is typeof row & { depth: number } => row.depth !== null,
        )
        .map((row) => ({
          depth: row.depth,
          cumulativeVolume: row.cumulativeVolume,
        })),
    [caliperRows],
  );

  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);

  /*
   * Completion Instruction API state.
   */
  const {
    activeCompletionInstruction,

    isLoading: isCompletionLoading,
    isSaving,
    error: completionError,

    saveEditing,
    startNewCompletionInstruction,

    setFillingMaterials,
    hasUnsavedChanges,
    cancelEditing,
  } = useCompletionInstruction(hole?.holeId);

  /*
   * Tubing Instruction API state.
   *
   * Completion Instruction uses the tubing intervals
   * from the selected drillhole's tubing instruction.
   */
  const {
    activeTubingInstruction,
    isLoading: isTubingLoading,
    error: tubingError,
  } = useTubingInstruction(hole?.holeId);

  /*
   * Reference data used to resolve IDs into names
   * and identify tubing equipment types.
   */
  const {
    subcontractors,
    employees,
    casingEquipments,
    suppliers,

    isReferenceLoading,
    referenceError,

    rigs,
    diameters,
    tubingSizes,
  } = useReference();

  const fillingMaterials = activeCompletionInstruction?.fillingMaterials ?? [];
  const unsupportedMaterialTypes = [...new Set(fillingMaterials
    .filter((material) => materialSpecs[material.materialType] === undefined)
    .map((material) => material.materialType))];

  /*
   * The completion sheet shipped with a full validator in
   * completionMaterial.utils.ts that nothing ever called, so negative
   * depths, reversed ranges, zero-thickness intervals, half-filled
   * depths and overlaps all saved without a word (TC-COM-307 to 312,
   * TC-COM-501 to 505, TC-COM-408).
   *
   * The shared interval validator is used instead of the local one so
   * the Completion sheet enforces the same rules, with the same
   * wording, as the Drilling and Reaming logs.
   *
   * The fill-depth limits are deliberately left open: TC-COM-502 asks
   * the business to decide whether materials are bounded by the tubing
   * bottom or the final depth, so nothing is enforced on that axis yet.
   */
  const materialValidation = useMemo(
    () =>
      validateIntervals(
        fillingMaterials.map((material) => ({
          id: material.id,
          fromDepth: material.fromDepth,
          toDepth: material.toDepth,
          label: material.nameEn,
        })),
        {
          itemLabel: "material",
          overlapSeverity: "error",
          // The sheet asks for the bottom first, so the messages name
          // the fields the way the user sees them.
          shallowLabel: "To depth",
          deepLabel: "From bottom depth",
        },
      ),
    [fillingMaterials],
  );

  const { status, runSave, clearStatus } = useSaveStatus({
    successMessage: t("dynamic.completionSaved"),
  });

  // TC-COM-409: no warning when leaving with unsaved materials.
  useUnsavedChanges({
    isDirty: hasUnsavedChanges,
    message:
      t("dynamic.completionUnsavedChanges"),
  });

  /*
   * TC-COM-407: the save error was re-thrown past the click handler.
   * TC-COM-406: a failed save used to set the page-level error, which
   * swapped the whole editor for an "Unable to load" panel and hid the
   * very edits the user was being asked to retry. It is reported in
   * the toolbar now and the editor stays on screen.
   */
  async function handleSave() {
    if (!materialValidation.canSave) return;

    await runSave(() => saveEditing());
  }

  /*
   * Resolve General Info IDs into reference objects.
   */
  const subContractor =
    subcontractors.find((item) => item.id === generalInfo?.subContractorId) ??
    null;

  const hydrogeologist =
    employees.find((item) => item.id === generalInfo?.hydrogeologistId) ?? null;

  const supervisor =
    employees.find((item) => item.id === generalInfo?.supervisorId) ?? null;
  const rig = rigs.find((item) => item.id === generalInfo?.rigId) ?? null;
  const diameter =
    diameters.find((item) => item.id === generalInfo?.diameterId) ?? null;

  /*
   * Combine the Completion API model, Tubing API model,
   * shared drillhole data and reference names into the
   * report model used by the screen and print components.
   */
  const reportData = useMemo(() => {
    if (
      !activeCompletionInstruction ||
      !activeTubingInstruction ||
      !project ||
      !hole ||
      !generalInfo
    ) {
      return null;
    }

    return mapCompletionInstructionToReport({
      completionInstruction: activeCompletionInstruction,

      tubingInstruction: activeTubingInstruction,

      project,
      drillHole: hole,

      subContractor,
      hydrogeologist,
      supervisor,
      rig: rig,
      drillingDiameter: diameter,
      casingDiameter: null,

      generalInfo,
      suppliers,
      tubingSizes,
    });
  }, [
    activeCompletionInstruction,
    activeTubingInstruction,
    project,
    hole,
    generalInfo,
    suppliers,
    subContractor,
    hydrogeologist,
    supervisor,
    rig,
    diameter,
  
    tubingSizes,]);

  /*
   * All hooks must remain above conditional returns.
   */
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Completion Instruction - ${hole?.holeId ?? "Report"}`,
  });

  const isLoading =
    isCompletionLoading || isTubingLoading || isReferenceLoading || materialSpecLoading;

  const error = completionError || tubingError || referenceError || materialSpecError;

  /*
   * No drillhole selected.
   */
  if (!project || !hole || !generalInfo) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-amber-900">
            <LocalizedText messageKey="ui.noDrillholeSelected" /></h1>

          <p className="mt-2 text-sm text-amber-700">
            <LocalizedText messageKey="ui.selectAndApplyADrillholeFromThe" /></p>

          <Link
            to="/general-info"
            className="
              mt-4 inline-flex rounded-lg bg-slate-900
              px-4 py-2 text-sm font-semibold text-white
              shadow-sm hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="generalInfo.goToGeneralInfo" /></Link>
        </div>
      </div>
    );
  }

  /*
   * Loading state.
   */
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-6 text-center text-sm font-medium text-blue-700">
          <LocalizedText messageKey="dynamic.loadingCompletion" params={{ holeId: hole.holeId }} />
        </div>
      </div>
    );
  }

  /*
   * API or reference-data error.
   */
  if (error) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-red-900">
            <LocalizedText messageKey="ui.unableToLoadCompletionInstruction" /></h1>

          <p className="mt-2 text-sm text-red-700">{error}</p>

          <Link
            to="/general-info"
            className="
              mt-4 inline-flex rounded-lg bg-slate-900
              px-4 py-2 text-sm font-semibold text-white
              shadow-sm hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="ui.backToGeneralInfo" /></Link>
        </div>
      </div>
    );
  }

  /*
   * Tubing data is required because the Completion
   * report uses its tubing intervals.
   */
  if (!activeTubingInstruction) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-amber-900">
            <LocalizedText messageKey="ui.tubingInstructionNotFound" /></h1>

          <p className="mt-2 text-sm text-amber-700">
            {t("dynamic.completionRequiresTubing", { holeId: hole.holeId })}
          </p>

          <Link
            to={`/tubing-instruction/${hole.holeId}`}
            className="
              mt-4 inline-flex rounded-lg bg-slate-900
              px-4 py-2 text-sm font-semibold text-white
              shadow-sm hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="ui.goToTubingInstruction" /></Link>
        </div>
      </div>
    );
  }

  /*
   * Completion record not found.
   */
  if (!activeCompletionInstruction) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">
            <LocalizedText messageKey="ui.completionInstructionNotFound" /></h1>

          <p className="mt-2 text-sm text-slate-600">
            <LocalizedText messageKey="dynamic.completionMissingDetail" params={{ holeId: hole.holeId }} />
          </p>

          <button
            onClick={() =>
              startNewCompletionInstruction(
                activeTubingInstruction?.tubingBottomDepth ?? null,
              )
            }
            className="
              mt-4 inline-flex rounded-lg bg-slate-900
              px-4 py-2 text-sm font-semibold text-white
              shadow-sm hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="ui.startANewCompletionInstruction" /></button>
        </div>
      </div>
    );
  }

  /*
   * Mapper failed to create the report.
   */
  if (!reportData) {
    return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm font-medium text-red-700">
          <LocalizedText messageKey="ui.unableToPrepareTheCompletionInstructionReport" /></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            <LocalizedText messageKey="ui.completionInstruction" /></h1>

          <p className="text-sm text-slate-500">
            {t("dynamic.completionEditingDetail", { holeId: hole.holeId })}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/general-info"
            className="
              rounded-lg bg-slate-200 px-4 py-2
              text-sm font-semibold text-slate-700 shadow-sm
              hover:bg-slate-300
            "
          >
            <LocalizedText messageKey="ui.backToGeneralInfo" /></Link>
          <Link
            to={`/drilling-instruction/${hole?.holeId}`}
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
              to={`/reaming-instruction/${hole?.holeId}`}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
            >
              <LocalizedText messageKey="ui.reamingInstruction" /></Link>
          )}

          <Link
            to={`/tubing-instruction/${hole?.holeId}`}
            className="rounded-lg bg-yellow-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-yellow-700"
          >
            <LocalizedText messageKey="ui.tubingInstruction" /></Link>

          {/* <button
            type="button"
            onClick={() => void saveEditing()}
            disabled={isSaving || unsupportedMaterialTypes.length > 0}
            className="
              rounded-lg bg-green-600 px-4 py-2
              text-sm font-semibold text-white shadow-sm
              hover:bg-green-700
              disabled:cursor-not-allowed
              disabled:bg-green-300
            "
          >
            {isSaving ? <LocalizedText messageKey="dynamic.saveProgress" /> : <LocalizedText messageKey="dynamic.save" />}
          </button> */}

          <button
            type="button"
            onClick={handlePrint}
            disabled={isSaving}
            className="
              rounded-lg bg-blue-600 px-4 py-2
              text-sm font-semibold text-white shadow-sm
              hover:bg-blue-700
              disabled:cursor-not-allowed
              disabled:bg-blue-300
            "
          >
            <LocalizedText messageKey="action.print" /></button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,auto)_460px] print:block">
        {/*
         * The printable root. react-to-print prints everything
         * inside this element.
         */}
        <div ref={printRef}>
          <CompletionInstructionReportView
            data={reportData}
            hasConcreteApron={generalInfo?.isConcreteApron === true}
            casingEquipments={casingEquipments}
            materialSpecs={materialSpecs}
            caliperReadings={caliperReadings}
            /* Use the same requested hole depth as the Drilling Instruction.
               Never substitute realised collar depth or reaming depth here. */
            holeBottomDepthM={generalInfo?.finalDepthInstruction ?? null}
          />
        </div>

        <div className="sticky top-6 max-h-[calc(100vh-48px)] space-y-2 overflow-y-auto print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={
                isSaving || !materialValidation.canSave || !hasUnsavedChanges
              }
            >
              {isSaving ? <LocalizedText messageKey="dynamic.saveProgress" /> : <LocalizedText messageKey="dynamic.save" />}
            </Button>

            {/* TC-COM-410: there was no Cancel on this page at all. */}
            <Button
              variant="quiet"
              size="sm"
              onClick={() => {
                clearStatus();
                cancelEditing();
              }}
              disabled={isSaving || !hasUnsavedChanges}
            >
              <LocalizedText messageKey="ui.revert" /></Button>

            {hasUnsavedChanges && (
              <span className="text-[11px] text-[var(--color-amber)]">
                <LocalizedText messageKey="ui.unsavedChanges" /></span>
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

          {!materialValidation.canSave && (
            <StatusBanner tone="error">
              <LocalizedText messageKey="ui.fixTheHighlightedMaterialsBeforeSaving" /></StatusBanner>
          )}

          {unsupportedMaterialTypes.length > 0 && (
            <StatusBanner tone="error">
              Missing material specifications in Reference Tables for: {unsupportedMaterialTypes.join(", ")}.
              Material calculations cannot be printed until these types are resolved.
            </StatusBanner>
          )}
          <CompletionMaterialEditor
            firstMaterialBottomDepthM={
              generalInfo?.reamingDepthInstruction ?? hole?.maxDepth ?? null
            }
            materialSpecs={materialSpecs}
            materials={fillingMaterials}
            onChange={setFillingMaterials}
            issuesById={materialValidation.issuesById}
          />
        </div>
      </div>
    </div>
  );
}
