import { useFillingMaterials } from "./hooks/useFillingMaterials";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useMemo, useRef } from "react";
import { useReactToPrint } from "react-to-print";

import { useCompletionInstruction } from "./hooks/useCompletionInstruction";
import { useTubingInstruction } from "#features/tubing-instruction/hooks/useTubingInstruction.ts";
import { useReference } from "#shared/hooks/useReference.ts";

import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";
import { useHoleIdInUrl } from "#shared/hooks/useHoleIdInUrl.ts";

import { mapCompletionInstructionToReport } from "./utils/mapCompletionInstructionToReport";

import { CompletionInstructionReportView } from "./components/CompletionInstructionReportView";
import { CompletionInstructionEditPanel } from "./components/CompletionInstructionEditPanel";
import { CompletionInstructionHeader } from "./components/CompletionInstructionHeader";
import {
  CompletionInstructionLoadError,
  CompletionInstructionLoading,
  CompletionInstructionNoHole,
  CompletionInstructionNoTubing,
  CompletionInstructionNotFound,
  CompletionInstructionReportUnavailable,
} from "./components/CompletionInstructionStates";
import { useSaveStatus } from "#shared/hooks/useSaveStatus.ts";
import { useUnsavedChanges } from "#shared/hooks/useUnsavedChanges.ts";
import { validateIntervals } from "#shared/utils/intervalValidation.ts";
import { useCaliper } from "#features/caliper/hooks/useCaliper.ts";

export function CompletionInstructionPage() {
  const { t } = useTranslation();
  const printRef = useRef<HTMLDivElement>(null);

  const { materialSpecs, materialSpecError, materialSpecLoading } =
    useFillingMaterials();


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
    return <CompletionInstructionNoHole />;
  }

  /*
   * Loading state.
   */
  if (isLoading) {
    return <CompletionInstructionLoading holeId={hole.holeId} />;
  }

  /*
   * API or reference-data error.
   */
  if (error) {
    return <CompletionInstructionLoadError error={error} />;
  }

  /*
   * Tubing data is required because the Completion
   * report uses its tubing intervals.
   */
  if (!activeTubingInstruction) {
    return <CompletionInstructionNoTubing holeId={hole.holeId} />;
  }

  /*
   * Completion record not found.
   */
  if (!activeCompletionInstruction) {
    return (
      <CompletionInstructionNotFound
        holeId={hole.holeId}
        onStartNew={() =>
          startNewCompletionInstruction(
            activeTubingInstruction?.tubingBottomDepth ?? null,
          )
        }
      />
    );
  }

  /*
   * Mapper failed to create the report.
   */
  if (!reportData) {
    return <CompletionInstructionReportUnavailable />;
  }

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <CompletionInstructionHeader
        holeId={hole.holeId}
        isReaming={generalInfo?.isReaming}
        isSaving={isSaving}
        onPrint={handlePrint}
      />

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

        <CompletionInstructionEditPanel
          isSaving={isSaving}
          hasUnsavedChanges={hasUnsavedChanges}
          materialValidation={materialValidation}
          status={status}
          unsupportedMaterialTypes={unsupportedMaterialTypes}
          firstMaterialBottomDepthM={
            generalInfo?.reamingDepthInstruction ?? hole?.maxDepth ?? null
          }
          materialSpecs={materialSpecs}
          fillingMaterials={fillingMaterials}
          onSave={handleSave}
          clearStatus={clearStatus}
          cancelEditing={cancelEditing}
          setFillingMaterials={setFillingMaterials}
        />
      </div>
    </div>
  );
}
