import { LocalizedText } from "../i18n/LocalizedText";
import { useTranslation } from "../i18n/useTranslation";
import { useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";

import { Link } from "react-router-dom";

import { DrillingInstructionReportView } from "../components/drilling-instruction/DrillingInstructionReportView";
import { DrillingInstructionPrintView } from "../components/drilling-instruction/DrillingInstructionPrintView";
import { LithologyLayerEditor } from "../components/helper/LithologyLayerEditor";

import { mapGeneralInfoToDrillingInstruction } from "../mappers/mapGeneralInfoToDrillingInstruction";
import { useSelectedHoleStore } from "../store/useSelectedDrillholeStore";
import { useHoleIdInUrl } from "../hooks/useHoleIdInUrl";
import { useReference } from "../hooks/useReference";
import { useLithologyLayers } from "../hooks/useLithologyLayers";
import { useSaveStatus } from "../hooks/useSaveStatus";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges";
import { Button, ButtonLink } from "../components/ui/Button";
import { StatusBanner, EmptyState } from "../components/ui/StatusBanner";
import { isReamingApplicable } from "../utils/reamingVisibility.ts";
import { requestedDrillingDepth } from "../utils/instructionDepth.ts";

export function DrillingInstructionPage() {
  const { t } = useTranslation();
  const printRef = useRef<HTMLDivElement>(null);

  const project = useSelectedHoleStore((state) => state.project);
  const hole = useSelectedHoleStore((state) => state.hole);

  // The URL carried a hole id that the page never read (see the hook).
  useHoleIdInUrl(hole?.holeId, "drilling-instruction");
  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);
  const [isLithologyValid, setIsLithologyValid] = useState(true);

  const {
    subcontractors,
    employees,
    rigs,
    diameters,

    isSubcontractorsLoading,
    isEmployeesLoading,
    isRigsLoading,
    isDiametersLoading,

    subcontractorsError,
    employeesError,
    rigsError,
    diametersError,
  } = useReference();

  const {
    lithologyLayers,
    setLithologyLayers,
    isLithologyLoading,
    isLithologySaving,
    lithologyError,
    canSaveLithology,
    hasUnsavedLithologyChanges,
    reloadLithologyLayers,
    cancelLithologyChanges,
    saveLithologyChanges,
  } = useLithologyLayers(hole?.holeId);

  const { status, runSave, clearStatus } = useSaveStatus({
    successMessage: "Lithological layers saved.",
  });

  // Edits were lost silently when leaving the page (TC-DRIL-413).
  useUnsavedChanges({
    isDirty: hasUnsavedLithologyChanges,
    message:
      "The lithological layers have unsaved changes. Leave the page and lose them?",
  });

  // runSave catches the rejection, so a failed save no longer escapes
  // into the console as an unhandled promise (TC-DRIL-407).
  async function handleSaveLayers() {
    await runSave(() => saveLithologyChanges());
  }

  function handleRevertLayers() {
    clearStatus();
    cancelLithologyChanges();
  }

  const subcontractor = subcontractors.find(
    (item) => item.id === generalInfo?.subContractorId,
  );

  const hydrogeologist = employees.find(
    (item) => item.id === generalInfo?.hydrogeologistId,
  );

  const rig = rigs.find((item) => item.id === generalInfo?.rigId);

  const diameter = diameters.find(
    (item) => item.id === generalInfo?.diameterId,
  );

  const data = useMemo(() => {
    if (!generalInfo || !project || !hole) {
      return null;
    }

    return mapGeneralInfoToDrillingInstruction(
      generalInfo,
      project,
      hole,
      subcontractor ?? null,
      hydrogeologist ?? null,
      rig ?? null,
      diameter ?? null,
    );
  }, [
    generalInfo,
    project,
    hole,
    subcontractor,
    hydrogeologist,
    rig,
    diameter,
  ]);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: hole
      ? `Drilling Instruction - ${hole.holeId}`
      : "Drilling Instruction",
  });

  const isReferenceLoading = [
    isSubcontractorsLoading,
    isEmployeesLoading,
    isRigsLoading,
    isDiametersLoading,
  ].some(Boolean);

  const referenceError = [
    subcontractorsError,
    employeesError,
    rigsError,
    diametersError,
  ].find(Boolean);

  // This guard is safe here because all hooks have already been called.
  if (!project || !hole || !generalInfo) {
    return (
      <div className="min-h-screen bg-[var(--color-page)] p-6">
        <div className="mx-auto max-w-xl">
          <EmptyState
            title={t("ui.noDrillholeApplied")}
            action={
              <ButtonLink to="/general-info" variant="secondary">
                <LocalizedText messageKey="generalInfo.goToGeneralInfo" /></ButtonLink>
            }
          >
            <LocalizedText messageKey="ui.applyADrillholeOnTheGeneralInfo" /></EmptyState>
        </div>
      </div>
    );
  }

  if (isReferenceLoading) {
    return (
      <div className="min-h-screen bg-[var(--color-page)] p-6">
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
          <LocalizedText messageKey="ui.loadingDrillingInstructionData" /></div>
      </div>
    );
  }

  if (referenceError) {
    return (
      <div className="min-h-screen bg-[var(--color-page)] p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {referenceError}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[var(--color-page)] p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <LocalizedText messageKey="ui.unableToPrepareTheDrillingInstruction" /></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-page)] p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            <LocalizedText messageKey="ui.drillingInstruction" /></h1>

          <p className="text-sm text-slate-500">
            View drilling instruction and edit lithology layers for{" "}
            <span className="font-semibold text-slate-700">{hole.holeId}</span>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/general-info"
            className="
              rounded-lg bg-slate-200 px-4 py-2 text-sm
              font-semibold text-slate-700 shadow-sm
              hover:bg-slate-300
            "
          >
            <LocalizedText messageKey="ui.backToGeneralInfo" /></Link>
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
            to={`/tubing-instruction/${hole.holeId}`}
            className="rounded-lg bg-yellow-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <LocalizedText messageKey="ui.tubingInstruction" /></Link>
          <Link
            to={`/completion-instruction/${hole.holeId}`}
            className="rounded-lg bg-slate-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-700"
          >
            <LocalizedText messageKey="ui.completionInstruction" /></Link>

          <button
            type="button"
            onClick={handlePrint}
            disabled={!isLithologyValid}
            className="
              rounded-lg bg-blue-600 px-4 py-2 text-sm
              font-semibold text-white shadow-sm
              hover:bg-blue-700
              disabled:cursor-not-allowed disabled:bg-blue-300
            "
          >
            <LocalizedText messageKey="action.print" /></button>

          {/* <Button size="sm" variant="quiet" onClick={handlePrint}>
            Print
          </Button> */}
        </div>
      </div>

      {isLithologyLoading && (
        <StatusBanner tone="info"><LocalizedText messageKey="ui.loadingLithologyLayers" /></StatusBanner>
      )}

      {/*
        A failed load offers a reload, because until it succeeds Save is
        disabled: saving an empty editor would replace the stored log
        and delete every layer of the hole (TC-DRIL-408).
      */}
      {lithologyError && (
        <StatusBanner
          tone="error"
          action={
            canSaveLithology
              ? undefined
              : { label: "Reload layers", onClick: reloadLithologyLayers }
          }
        >
          {lithologyError}
        </StatusBanner>
      )}

      {status.kind === "saved" && (
        <StatusBanner tone="success">{status.message}</StatusBanner>
      )}

      {/* Screen workspace */}
      {!isLithologyLoading && (
        <div className="grid grid-cols-[minmax(0,auto)_420px] items-start gap-6 print:block">
          <DrillingInstructionReportView
            data={data}
            lithologyLayers={lithologyLayers}
          />

          <div className="sticky top-6 max-h-[calc(100vh-48px)] print:hidden">
            <div className="flex flex-wrap items-center gap-2 pb-2">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveLayers}
                disabled={
                  isLithologySaving ||
                  isLithologyLoading ||
                  !isLithologyValid ||
                  !canSaveLithology ||
                  !hasUnsavedLithologyChanges
                }
              >
                {isLithologySaving ? t("dynamic.saveProgress") : t("dynamic.saveLayers")}
              </Button>

              {/* There was no way to undo an edit on this page
                  (TC-DRIL-414). */}
              <Button
                variant="quiet"
                size="sm"
                onClick={handleRevertLayers}
                disabled={isLithologySaving || !hasUnsavedLithologyChanges}
              >
                <LocalizedText messageKey="ui.revert" /></Button>

              {hasUnsavedLithologyChanges && (
                <span className="text-[11px] text-[var(--color-amber)]">
                  <LocalizedText messageKey="ui.unsavedChanges" /></span>
              )}

              {!isLithologyValid && (
                <p className="w-full text-[11px] text-[var(--color-danger)]">
                  <LocalizedText messageKey="ui.fixTheHighlightedLayersBeforeSaving" /></p>
              )}

              {status.kind === "error" && (
                <p className="w-full text-[11px] text-[var(--color-danger)]">
                  {status.message}
                </p>
              )}
            </div>
            <LithologyLayerEditor
              layers={lithologyLayers}
              onChange={setLithologyLayers}
              maxDepth={requestedDrillingDepth(generalInfo)}
              maxDepthLabel="requested drilling depth"
              onValidityChange={setIsLithologyValid}
            />
          </div>
        </div>
      )}

      {/* Hidden print view */}
      <div className="fixed left-[-9999px] top-0">
        <DrillingInstructionPrintView
          printRef={printRef}
          data={data}
          lithologyLayers={lithologyLayers}
        />
      </div>
    </div>
  );
}
