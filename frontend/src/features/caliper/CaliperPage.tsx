import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useMemo } from "react";

import { CaliperImportCard } from "./components/CaliperImportCard";
import { CaliperSummaryCard } from "./components/CaliperSummaryCard";
import { CaliperTable } from "./components/CaliperTable";

import { useCaliper } from "./hooks/useCaliper";
import { useReference } from "#shared/hooks/useReference.ts";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";

import { convertInchToMm } from "#shared/utils/diameterConverter.ts";
import { toCsv } from "./utils/caliperCalculations";

import type { Diameter } from "#shared/types/common.types.ts";
import { useUnsavedChanges } from "#shared/hooks/useUnsavedChanges.ts";
import { useSaveStatus } from "#shared/hooks/useSaveStatus.ts";
import { Button } from "#shared/ui/Button.tsx";
import { StatusBanner } from "#shared/ui/StatusBanner.tsx";
import {
  calculateCasingVolume,
  crossoverDepthFromIntervals,
  outsideDiameterForDn,
} from "#features/well-diagram/utils/casingVolume.ts";
import { useTubingInstruction } from "#features/tubing-instruction/hooks/useTubingInstruction.ts";

function diameterToMm(diameter: Diameter | undefined): number | null {
  if (!diameter) {
    return null;
  }

  if (diameter.unit === "mm") {
    const parsed = Number(diameter.value);

    return Number.isFinite(parsed) ? parsed : null;
  }

  const converted = Number(convertInchToMm(diameter.value));

  return Number.isFinite(converted) ? converted : null;
}

/** HG_REF_CasingEquipment row 2 is the crossover / reducer. */
const CROSSOVER_TUBE_TYPE_ID = "2";

export function CaliperPage() {
  const { t } = useTranslation();
  const project = useSelectedHoleStore((state) => state.project);
  const hole = useSelectedHoleStore((state) => state.hole);
  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);

  // The string geometry the casing volume is computed from.
  const { activeTubingInstruction } = useTubingInstruction(hole?.holeId);

  const { diameters, tubingSizes } = useReference();

  const holeDefaults = useMemo(() => {
    const reamingDiameter = diameters.find(
      (item) => item.id === generalInfo?.reamingDiameterId,
    );

    const drillingDiameter = diameters.find(
      (item) => item.id === generalInfo?.diameterId,
    );

    return {
      bitDiameterMm:
        diameterToMm(reamingDiameter) ?? diameterToMm(drillingDiameter),
      finalDepthM:
        generalInfo?.reamingDepthInstruction ??
        hole?.maxDepth ??
        null,
      /*
       * Computed, as the masterfile's Caliper!H4 does it, instead of
       * being a number the user had to work out and type.
       */
      casingVolumeL: calculateCasingVolume({
        /*
         * The OD, looked up from the nominal DN. General Info stores the
         * DN, and Completion_Instru!R8 computes the volume from Q8,
         * which is the OD — passing the DN straight through understated
         * the casing volume by more than a fifth.
         */
        upperCasingOdMm: outsideDiameterForDn(
          generalInfo?.nominalDiameterUpperCasing,
          tubingSizes,
        ),
        lowerCasingOdMm: outsideDiameterForDn(
          generalInfo?.nominalDiameterLowerCasing,
          tubingSizes,
        ),
        crossoverDepthM: crossoverDepthFromIntervals(
          activeTubingInstruction?.intervals ?? [],
          CROSSOVER_TUBE_TYPE_ID,
        ),
        tubingBottomDepthM: activeTubingInstruction?.tubingBottomDepth ?? null,
        hasCrossover: generalInfo?.isCrossoverReducer ?? false,
      }),
    };
    // hole.maxDepth, not the hole object: it is rebuilt every render.
  }, [
    diameters,
    generalInfo,
    activeTubingInstruction,
    tubingSizes,
    hole?.maxDepth,
  ]);

  const {
    rows,
    meta,
    parameters,
    summary,
    isImporting,
    isLoading,
    isSaving,
    error,
    hasChanges,
    hasUnsavedChanges,
    isSaved,
    editedCount,
    importFile,
    updateCell,
    addRow,
    removeRow,
    resetRows,
    clearImport,
    updateParameter,
    saveCaliperLog,
  } = useCaliper(holeDefaults, hole?.holeId);

  const { status, runSave } = useSaveStatus({
    successMessage: "Caliper log saved.",
  });

  // runSave catches the rejection, so a failed save reports itself and
  // leaves the imported rows on screen to be retried.
  async function handleSave() {
    await runSave(() => saveCaliperLog());
  }

  function handleExportCsv() {
    const blob = new Blob([toCsv(rows)], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${meta?.wellName || hole?.holeId || "caliper"}_caliper.csv`;

    link.click();

    URL.revokeObjectURL(url);
  }

  /*
   * Now that the log can be stored, the guard asks about real unsaved
   * work rather than about every import. An import that has never been
   * saved still counts as dirty: there is nothing on the server to
   * compare it against, so the whole thing is at risk.
   * (TC-CAL-104 / TC-CAL-701)
   */
  useUnsavedChanges({
    isDirty: hasUnsavedChanges,
    message:
      "The caliper log has unsaved changes. Leave the page and lose them?",
  });

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-5">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900"><LocalizedText messageKey="sheet.caliper" /></h1>
          <p className="text-sm text-slate-500">
            {hole
              ? `Borehole volume from the caliper log of ${hole.holeId}${
                  project ? ` · ${project.projectId}` : ""
                }.`
              : "Import a caliper log and review the borehole volume."}
          </p>
        </div>

        {rows.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={isSaving || !hole || !hasUnsavedChanges}
              title={
                hole
                  ? undefined
                  : "Pick a drillhole on General Info before saving."
              }
            >
              {isSaving ? t("dynamic.saveProgress") : t("dynamic.save")}
            </Button>

            {hasUnsavedChanges && (
              <span className="text-[11px] text-[var(--color-amber)]">
                <LocalizedText messageKey="ui.unsavedChanges" /></span>
            )}

            <button
              onClick={resetRows}
              disabled={!hasChanges}
              className="
                rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm
                hover:bg-slate-300
                disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400
              "
            >
              <LocalizedText messageKey="ui.resetToImported" /></button>

            <button
              onClick={handleExportCsv}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <LocalizedText messageKey="ui.exportCSV" /></button>
          </div>
        )}
      </div>

      {isLoading && (
        <StatusBanner tone="info"><LocalizedText messageKey="ui.loadingTheSavedCaliperLog" /></StatusBanner>
      )}

      {status.kind === "saved" && (
        <StatusBanner tone="success">{status.message}</StatusBanner>
      )}

      {status.kind === "error" && (
        <StatusBanner
          tone="error"
          action={{ label: t("dynamic.referenceTryAgain"), onClick: () => void handleSave() }}
        >
          {status.message}
        </StatusBanner>
      )}

      {/* Saving needs a hole to attach the log to. */}
      {rows.length > 0 && !hole && (
        <StatusBanner tone="warning">
          <LocalizedText messageKey="ui.thisImportCannotBeSavedUntilA" /></StatusBanner>
      )}

      {!hole && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          No drillhole is selected. You can still import a LAS file, but the bit
          diameter and final depth will not be prefilled. Pick a hole on the
          General Info page to have them filled in.
        </div>
      )}

      {editedCount > 0 && (
        <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          {editedCount} row{editedCount === 1 ? "" : "s"} changed since the
          import.{" "}
          {isSaved
            ? "Saved changes are kept with the hole."
            : "Choose Save to keep them with the hole."}
        </div>
      )}

      <CaliperImportCard
        meta={meta}
        isImporting={isImporting}
        error={error}
        onImportFile={importFile}
        onClearImport={clearImport}
      />

      {rows.length > 0 && (
        <>
          <CaliperSummaryCard
            parameters={parameters}
            summary={summary}
            onUpdateParameter={updateParameter}
          />

          <CaliperTable
            rows={rows}
            onUpdateCell={updateCell}
            onAddRow={addRow}
            onRemoveRow={removeRow}
          />
        </>
      )}

      {rows.length === 0 && !error && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h3 className="text-lg font-semibold text-slate-700">
            <LocalizedText messageKey="ui.noCaliperDataYet" /></h3>
          <p className="mt-2 text-sm text-slate-500">
            <LocalizedText messageKey="ui.importALASFileAboveToBuild" /></p>
        </div>
      )}
    </div>
  );
}
