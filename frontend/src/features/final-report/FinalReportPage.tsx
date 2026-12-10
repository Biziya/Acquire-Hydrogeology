import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useMemo } from "react";

import { useCompletionInstruction } from "#features/completion-instruction/hooks/useCompletionInstruction.ts";
import { useInputReport } from "#features/input-report/useInputReport.ts";
import { useLogCompletion } from "#features/log-completion/hooks/useLogCompletion.ts";
import { useReference } from "#shared/hooks/useReference.ts";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";

import { PageStates } from "#shared/ui/PageStates.tsx";
import { outsideDiameterForDn } from "#features/well-diagram/utils/casingVolume.ts";
import { deriveZoneBoundaries } from "./utils/zoneBoundaries";
import { finalWellProfileMaterials } from "./utils/finalWellProfile";

import { weightKg } from "./utils/completionVolumes";
import { useTubingInstruction } from "#features/tubing-instruction/hooks/useTubingInstruction.ts";

import { FILLING_ZONES } from "./utils/fillingZones";
import {
  buildAnnulusGeometry,
  buildFinalReportZones,
  casingVolumeInAnnulus,
  theoreticalWeightKg,
  toCaliperReadings,
  type TheoreticalZoneInputs,
} from "./utils/finalReportModel";
import { useCaliper } from "#features/caliper/hooks/useCaliper.ts";
import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import {
  FinalReportSheet,
  type FinalReportSheetData,
} from "./components/FinalReportSheet";
import { Button, ButtonLink } from "#shared/ui/Button.tsx";
import { formatCoordinate } from "#shared/utils/format.ts";
import { createDepthScale } from "#features/completion-instruction/utils/completionMaterial.utils.ts";
import { employeeNameById } from "#shared/utils/employeeName.ts";

export function FinalReportPage() {
  const { t } = useTranslation();
  const hole = useSelectedHoleStore((state) => state.hole);
  const project = useSelectedHoleStore((state) => state.project);
  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);

  const {
    completionPhases,
    subcontractors,
    gravelSizes,
    employees,
    casingEquipments,
    diameters,
    tubingSizes,
  } = useReference();

  // The string geometry the theoretical volumes are measured against.
  const { activeTubingInstruction } = useTubingInstruction(hole?.holeId);

  const {
    derivedEntries,
    isLoading: isLogLoading,
    isMissing: isLogMissing,
    error: logError,
  } = useLogCompletion(hole?.holeId);

  /*
   * The input report supplies every logging depth on this page. When it
   * fails to load, the depths showed "-" as though nothing had been
   * logged, which is indistinguishable from a hole that genuinely has
   * no depths (TC-FR-702).
   */
  const { activeReport: inputReport, error: inputReportError } = useInputReport(
    hole?.holeId,
  );

  const { activeCompletionInstruction } = useCompletionInstruction(
    hole?.holeId,
  );

  /**
   * The depth each zone boundary sits at.
   *
   * Logged first, instructed second. The input report holds what the
   * logging run actually found; the completion instruction holds what
   * was planned. Reading only the logged values meant the zone table
   * printed dashes for a hole with no input report while the
   * cross-section beside it, which reads the instruction, showed real
   * depths — two columns of the same sheet disagreeing because they
   * were fed from different places.
   *
   * Falling back to the instruction keeps them aligned. A hole with
   * logged depths still shows those, so nothing measured is overridden
   * by a plan.
   */
  const boundaries = useMemo(
    () =>
      deriveZoneBoundaries({
        report: inputReport,
        materials: activeCompletionInstruction?.fillingMaterials ?? [],
        screenTopDepth: activeTubingInstruction?.screenTopDepth ?? null,
        screenBottomDepth: activeTubingInstruction?.screenBottomDepth ?? null,
      }),
    [inputReport, activeCompletionInstruction, activeTubingInstruction],
  );

  const finalDepth =
    inputReport?.finalDepthM ??
    activeTubingInstruction?.tubingBottomDepth ??
    null;

  /*
   * The annulus the theoretical volumes are measured in. See
   * buildAnnulusGeometry.
   */
  const annulusGeometry = useMemo(
    () =>
      buildAnnulusGeometry({
        diameters,
        tubingSizes,
        generalInfo,
        activeTubingInstruction,
      }),
    [diameters, tubingSizes, generalInfo, activeTubingInstruction],
  );

  /** What the Theoretical column of every zone is computed from. */
  const theoretical: TheoreticalZoneInputs = {
    boundaries,
    annulusGeometry,
    activeTubingInstruction,
    generalInfo,
    hole,
  };

  /*
   * The caliper log for this hole, which the bulk density below is
   * measured against. A hole with no import simply leaves that column
   * blank, exactly as it did before.
   */
  const { rows: caliperRows } = useCaliper({}, hole?.holeId);

  const caliperReadings = useMemo(
    () => toCaliperReadings(caliperRows),
    [caliperRows],
  );

  /** The casing standing in one zone, in litres. */
  function casingVolumeIn(topM: number, bottomM: number): number {
    return casingVolumeInAnnulus(annulusGeometry, topM, bottomM);
  }

  const zones = useMemo(
    () =>
      buildFinalReportZones({
        completionPhases,
        derivedEntries,
        caliperReadings,
        casingVolumeIn,
        theoretical,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      completionPhases,
      derivedEntries,
      boundaries,
      activeCompletionInstruction,
      caliperReadings,
      casingVolumeIn,
    ],
  );

  const subcontractorName =
    subcontractors.find((item) => item.id === generalInfo?.subContractorId)
      ?.name ?? "-";

  const hydrogeologistName =
    employeeNameById(employees, generalInfo?.hydrogeologistId) || "-";

  const supervisorName =
    employeeNameById(employees, generalInfo?.supervisorId) || "-";

  const gravelSizeName =
    gravelSizes.find((item) => item.id === generalInfo?.gravelSizeId)?.name ??
    "-";

  /*
   * What the printed sheet needs, assembled from the same derivations
   * the screen uses so the two cannot disagree about a number.
   */
  const sheetData: FinalReportSheetData = {
    header: {
      projectNo: project?.projectId ?? "",
      wellNo: hole?.holeId ?? "",
      x: formatCoordinate(hole?.x),
      y: formatCoordinate(hole?.y),
      z: formatCoordinate(hole?.z),
      contractor: subcontractorName,
    },

    drilledMm: annulusGeometry
      ? Math.sqrt((annulusGeometry.holeLitresPerMetre / 1000 / Math.PI) * 4) *
        2000
      : null,
    drilledLitresPerMetre: annulusGeometry?.holeLitresPerMetre ?? null,
    upperCasingOdMm: outsideDiameterForDn(
      generalInfo?.nominalDiameterUpperCasing,
      tubingSizes,
    ),
    upperCasingLitresPerMetre:
      annulusGeometry?.upperCasingLitresPerMetre ?? null,
    lowerCasingOdMm: outsideDiameterForDn(
      generalInfo?.nominalDiameterLowerCasing,
      tubingSizes,
    ),
    lowerCasingLitresPerMetre:
      annulusGeometry?.lowerCasingLitresPerMetre ?? null,
    hasCrossover: generalInfo?.isCrossoverReducer ?? false,

    /*
     * The sheet totals the three cement zones into one Cement column,
     * because they are the same material bought together.
     */
    cementProjectKg:
      (theoreticalWeightKg("headCement", theoretical) ?? 0) +
      (theoreticalWeightKg("gelCement", theoretical) ?? 0) +
      (theoreticalWeightKg("cementPlug", theoretical) ?? 0),
    cementRealisedKg: zones
      .filter((zone) => zone.key !== "clay" && zone.key !== "gravel")
      .reduce((total, zone) => total + (zone.realisedWeightKg ?? 0), 0),
    clayProjectKg: theoreticalWeightKg("clay", theoretical),
    clayRealisedKg:
      zones.find((zone) => zone.key === "clay")?.realisedWeightKg ?? null,
    gravelProjectKg: theoreticalWeightKg("gravel", theoretical),
    gravelRealisedKg:
      zones.find((zone) => zone.key === "gravel")?.realisedWeightKg ?? null,

    gravelSize: gravelSizeName,
    finalDepthM: finalDepth,

    /*
     * The same cross-section the Completion Instruction draws. Its
     * state is assembled from the completion instruction and the
     * tubing string, which is where that page gets it too.
     */
    diagramState: {
      groundLevelDepth: activeCompletionInstruction?.groundLevelDepth ?? 0,
      tubingBottomDepth:
        activeTubingInstruction?.tubingBottomDepth ??
        activeCompletionInstruction?.tubingBottomDepth ??
        0,
      fillingMaterials: finalWellProfileMaterials(
        activeCompletionInstruction?.fillingMaterials ?? [],
        boundaries,
        finalDepth,
      ),
      tubingIntervals: activeTubingInstruction?.intervals ?? [],
    },
    tubingIntervals: activeTubingInstruction?.intervals ?? [],
    realisedScreen: {
      topM: inputReport?.topScreenRealisedM ?? null,
      bottomM: inputReport?.bottomScreenRealisedM ?? null,
    },
    casingEquipments,
    depthToY: createDepthScale(
      Math.max(
        activeTubingInstruction?.tubingBottomDepth ?? 0,
        finalDepth ?? 0,
        1,
      ),
    ),

    zones: zones.map((zone) => ({
      key: zone.key,
      marker: zone.marker,
      labelMn: zone.labelMn,
      labelEn: zone.labelEn,
      supplier: "",
      markerFill: zone.markerFill,
      rowFill: zone.rowFill,
      topM: zone.topM,
      bottomM: zone.bottomM,
      thicknessM: zone.thicknessM,
      theoreticalVolumeLitres: zone.theoreticalVolumeLitres,
      theoreticalWeightKg: zone.theoreticalWeightKg,

      /*
       * What the caliper measured for this zone, and the weight that
       * volume implies at the material's own density. Bulk density
       * divides the realised volume by the first of these, so showing
       * both makes the ratio checkable.
       */
      caliperVolumeLitres: zone.caliperVolumeLitres,
      caliperWeightKg: weightKg(zone.caliperVolumeLitres, {
        kgPerCubicMetre:
          FILLING_ZONES.find((item) => item.key === zone.key)?.densityKgPerM3 ??
          null,
        kgPerBag: null,
      }),
      realisedVolumeLitres: zone.realisedVolumeLitres,
      realisedWeightKg: zone.realisedWeightKg,
      bulkDensity: zone.bulkDensity,
    })),

    date: generalInfo?.modifiedDate ?? generalInfo?.createdDate ?? "",
    hydrogeologist: hydrogeologistName,
    supervisor: supervisorName,
  };

  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Final Report - ${hole?.holeId ?? ""}`,
  });

  return (
    <div className="min-h-screen bg-[var(--color-page)] p-6">
      {/* The same header the instruction sheets use. */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-[15px] font-semibold leading-none text-[var(--color-ink)]">
            <LocalizedText messageKey="ui.finalFillingFile" /></h1>

          <p className="mt-1.5 text-[12px] leading-none text-[var(--color-ink-muted)]">
            {hole?.holeId ?? "No drillhole applied"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/general-info" size="sm">
            <LocalizedText messageKey="nav.generalInfo" /></ButtonLink>

          <ButtonLink to="/log-completion" size="sm">
            <LocalizedText messageKey="nav.logCompletion" /></ButtonLink>

          <ButtonLink to="/completion-report" size="sm">
            <LocalizedText messageKey="nav.completionReport" /></ButtonLink>

          <Button size="sm" variant="quiet" onClick={handlePrint}>
            <LocalizedText messageKey="action.print" /></Button>
        </div>
      </div>

      <PageStates
        hasHole={Boolean(hole)}
        isLoading={isLogLoading}
        error={logError}
        isMissing={isLogMissing}
        missingTitle={`No completion log for ${hole?.holeId ?? ""} yet`}
        missingTitleKey="dynamic.noCompletionLog"
        missingTitleParams={{ holeId: hole?.holeId ?? "" }}
        subject="final report"
      />

      {inputReportError && !logError && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("dynamic.finalReportLoggingDepthUnavailable")} {inputReportError}
        </div>
      )}

      {/*
        The sheet IS the page.

        It used to sit off screen as a print-only view while the page
        showed a scrolling analysis beside it: two documents for one
        report, and the one on screen looked nothing like the workbook.

        Still guarded, because an empty sheet drawn under an error
        message reads as real data (TC-CR-801).
      */}
      {hole && !isLogMissing && !isLogLoading && !logError && (
        <div className="flex justify-center pb-8">
          <FinalReportSheet data={sheetData} printRef={printRef} />
        </div>
      )}
    </div>
  );
}
