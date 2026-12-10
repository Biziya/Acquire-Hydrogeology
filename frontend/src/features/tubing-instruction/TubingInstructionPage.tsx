import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { useReactToPrint } from "react-to-print";

import { useTubingInstruction } from "./hooks/useTubingInstruction";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";
import { useHoleIdInUrl } from "#shared/hooks/useHoleIdInUrl.ts";
import { useSaveStatus } from "#shared/hooks/useSaveStatus.ts";
import { useUnsavedChanges } from "#shared/hooks/useUnsavedChanges.ts";
import { useReference } from "#shared/hooks/useReference.ts";
import { requestedDrillingDepth } from "#shared/utils/instructionDepth.ts";

import { mapTubingInstructionToReport } from "./utils/mapTubingInstructionToReport";
import { tubingInstructionValidationErrors } from "./utils/tubingInstructionValidation.ts";
import { TubingInstructionHeader } from "./components/TubingInstructionHeader.tsx";
import { TubingInstructionPrint } from "./components/TubingInstructionPrint.tsx";
import { TubingInstructionEditPanel } from "./components/TubingInstructionEditPanel.tsx";

export function TubingInstructionPage() {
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

    isReferenceLoading,
    referenceError,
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

  const validationErrors = useMemo(
    () =>
      tubingInstructionValidationErrors(
        activeTubingInstruction,
        generalInfo,
        instructionDepth,
      ),
    [activeTubingInstruction, generalInfo, instructionDepth],
  );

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
      <TubingInstructionHeader
        holeId={hole.holeId}
        isReaming={generalInfo?.isReaming}
        validationErrors={validationErrors}
        isSaving={isSaving}
        onPrint={handlePrint}
      />

      <div className="grid grid-cols-[minmax(0,auto)_460px] items-start gap-6 print:block">
        <TubingInstructionPrint
          printRef={printRef}
          reportData={reportData}
          casingEquipments={casingEquipments}
          generalInfo={generalInfo}
          suppliers={suppliers}
          screenMaterials={screenMaterials}
          subPurpose={hole?.subPurpose ?? null}
        />

        <TubingInstructionEditPanel
          totalsIntervals={
            (editableTubingInstruction ?? tubingInstruction)?.intervals ?? []
          }
          totalsTubingBottomDepth={reportData?.diagram?.tubingBottomDepth ?? null}
          subPurpose={hole?.subPurpose ?? null}
          activeTubingInstruction={activeTubingInstruction}
          generalInfo={generalInfo}
          casingEquipments={casingEquipments}
          suppliers={suppliers}
          screenMaterials={screenMaterials}
          tubingSizes={tubingSizes}
          casingLengths={casingLengths}
          instructionDepth={instructionDepth}
          isEditing={isEditing}
          isSaving={isSaving}
          hasUnsavedChanges={hasUnsavedChanges}
          validationErrors={validationErrors}
          status={status}
          handleSave={handleSave}
          handleCancel={handleCancel}
          clearStatus={clearStatus}
          startEditing={startEditing}
          updateReportField={updateReportField}
          setIntervals={setIntervals}
        />
      </div>

    </div>
  );
}
