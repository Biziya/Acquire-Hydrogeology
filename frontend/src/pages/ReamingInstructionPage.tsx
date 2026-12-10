import { LocalizedText } from "../i18n/LocalizedText";
import { useTranslation } from "../i18n/useTranslation";
import { useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";

import { Link } from "react-router-dom";

import { ReamingInstructionReportView } from "../components/reaming-instruction/ReamingInstructionReportView";
import { ReamingInstructionPrintView } from "../components/reaming-instruction/ReamingInstructionPrintView";
import { LithologyLayerEditor } from "../components/helper/LithologyLayerEditor";

import { useSelectedHoleStore } from "../store/useSelectedDrillholeStore";
import { useHoleIdInUrl } from "../hooks/useHoleIdInUrl";
import { useReference } from "../hooks/useReference";
import { mapGeneralInfoToReamingInstruction } from "../mappers/mapGeneralInfoReamingInstruction";
import { useLithologyLayers } from "../hooks/useLithologyLayers";
import { useSaveStatus } from "../hooks/useSaveStatus";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges";
import { Button, ButtonLink } from "../components/ui/Button";
import { StatusBanner, EmptyState } from "../components/ui/StatusBanner";
import { isReamingApplicable } from "../utils/reamingVisibility.ts";

export function ReamingInstructionPage() {
  const { t } = useTranslation();
  const printRef = useRef<HTMLDivElement>(null);
  const project = useSelectedHoleStore((state) => state.project);
  const hole = useSelectedHoleStore((state) => state.hole);

  // The URL carried a hole id that the page never read (see the hook).
  useHoleIdInUrl(hole?.holeId, "reaming-instruction");
  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);
  const [isLithologyValid, setIsLithologyValid] = useState(true);
  const isReaming = generalInfo?.isReaming ?? false;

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

  // TC-REAM-413: edits were lost silently when leaving the page.
  useUnsavedChanges({
    isDirty: hasUnsavedLithologyChanges,
    message:
      "The lithological layers have unsaved changes. Leave the page and lose them?",
  });

  // TC-REAM-407: the rejection is caught here rather than escaping.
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
  const reamingDiameter = diameters.find(
    (item) => item.id === generalInfo?.reamingDiameterId,
  );

  const data = useMemo(() => {
    if (!generalInfo || !project || !hole) {
      return null;
    }

    return mapGeneralInfoToReamingInstruction(
      generalInfo,
      project,
      hole,
      subcontractor ?? null,
      hydrogeologist ?? null,
      rig ?? null,
      reamingDiameter ?? null,
    );
  }, [
    generalInfo,
    project,
    hole,
    subcontractor,
    hydrogeologist,
    rig,
    reamingDiameter,
  ]);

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

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: hole
      ? `Reaming Instruction - ${hole.holeId}`
      : "Reaming Instruction",
  });

  /*
   * Order matters here. This check used to sit above the no-hole check,
   * so opening the page with no hole applied produced the red "Unable
   * to prepare the reaming instruction." panel instead of the friendly
   * message, and the Go to General Info button was never rendered
   * (TC-REAM-101, TC-REAM-102). The no-hole case is the specific one
   * and is answered first; the identical guard further down catches a
   * genuine mapping failure.
   */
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

  /*
   * Sits directly after the no-hole check, and for the same reason
   * that one is first: both need `generalInfo` loaded before they can
   * say anything, and the more specific message wins. Until now the
   * flag only changed the layout further down, so an unreamed hole
   * still got a reaming sheet - reachable by typing the URL, and from
   * the instruction-sheet buttons on General Info - complete with a
   * diagram for a hole nobody will ream.
   *
   * Only an explicit `true` opens the page; see reamingVisibility.ts
   * for why a record that never carried the flag is treated as not
   * reamed rather than as unknown.
   */
  if (!isReamingApplicable(generalInfo.isReaming)) {
    return (
      <div className="min-h-screen bg-[var(--color-page)] p-6">
        <div className="mx-auto max-w-xl">
          <EmptyState
            title={t("reaming.noReamingTitle")}
            action={
              <ButtonLink to="/general-info" variant="secondary">
                <LocalizedText messageKey="generalInfo.goToGeneralInfo" /></ButtonLink>
            }
          >
            <LocalizedText messageKey="ui.thisDrillholeSRecordHasReamingSet" /></EmptyState>
        </div>
      </div>
    );
  }

  if (isReferenceLoading) {
    return (
      <div className="min-h-screen bg-[var(--color-page)] p-6">
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
          <LocalizedText messageKey="ui.loadingReamingInstructionData" /></div>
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
        <StatusBanner tone="error">
          <LocalizedText messageKey="ui.unableToPrepareTheReamingInstructionFrom" /></StatusBanner>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-page)] p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            <LocalizedText messageKey="ui.reamingInstruction2" /></h1>

          <p className="mt-1.5 text-[12px] leading-none text-[var(--color-ink-muted)]">
            {hole.holeId}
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
          <Link
            to={`/drilling-instruction/${hole.holeId}`}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
          >
            <LocalizedText messageKey="ui.drillingInstruction" /></Link>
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
        </div>
      </div>

      {isLithologyLoading && (
        <StatusBanner tone="info"><LocalizedText messageKey="ui.loadingLithologyLayers" /></StatusBanner>
      )}

      {/* Save stays blocked until a load succeeds (TC-REAM-408). */}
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

      {!isLithologyLoading && (
        <div
          className={
            isReaming
              ? "grid grid-cols-[minmax(0,auto)_420px] items-start gap-6 print:block"
              : "flex justify-center print:block"
          }
        >
          <ReamingInstructionReportView
            data={data}
            lithologyLayers={lithologyLayers}
            isReaming={generalInfo.isReaming ?? false}
          />

          {isReaming && (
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

                {/* TC-REAM-414: there was no way to undo an edit here. */}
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
                maxDepth={generalInfo?.reamingDepthInstruction ?? null}
                maxDepthLabel="reaming depth"
                onValidityChange={setIsLithologyValid}
              />
            </div>
          )}
        </div>
      )}

      <div className="fixed left-[-9999px] top-0">
        <ReamingInstructionPrintView
          printRef={printRef}
          data={data}
          lithologyLayers={lithologyLayers}
          isReaming={generalInfo.isReaming ?? false}
        />
      </div>
    </div>
  );
}
