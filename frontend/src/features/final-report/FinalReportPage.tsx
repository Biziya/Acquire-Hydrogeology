import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useMemo } from "react";

import { useCompletionInstruction } from "#features/completion-instruction/hooks/useCompletionInstruction.ts";
import { useInputReport } from "#features/input-report/useInputReport.ts";
import { useLogCompletion } from "#features/log-completion/hooks/useLogCompletion.ts";
import { useReference } from "#shared/hooks/useReference.ts";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";

import {
  bulkDensity,
  findPhaseByName,
  thickness,
  volumeLitres,
  weightByPhase,
} from "#features/log-completion/utils/completionCalculations.ts";

import { PageStates } from "#shared/ui/PageStates.tsx";
import {
  caliperZoneVolume,
  casingVolumeBetween,
  crossoverDepthFromIntervals,
  diameterToMm,
  litresPerMetre,
  outsideDiameterForDn,
} from "#features/well-diagram/utils/casingVolume.ts";
import { deriveZoneBoundaries } from "./utils/zoneBoundaries";
import { finalWellProfileMaterials } from "./utils/finalWellProfile";

import {
  annulusVolumeLitres,
  gravelVolumeLitres,
  weightKg,
} from "./utils/completionVolumes";
import { convertInchToMm } from "#shared/utils/diameterConverter.ts";
import { useTubingInstruction } from "#features/tubing-instruction/hooks/useTubingInstruction.ts";

/** HG_REF_CasingEquipment row 2 is the crossover / reducer. */
const CROSSOVER_TUBE_TYPE_ID = "2";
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

/**
 * The five filling zones, listed top of hole downwards, matching the sheet's
 * numbering from -5- at the surface to -1- at the screen.
 *
 * `densityKgPerM3` is a genuine material constant, taken from the workbook's
 * reference tab, so it is safe to inline.
 *
 * The caliper volume each zone should have taken is deliberately NOT inlined.
 * It is computed per well from that well's caliper log, and the values in the
 * sample workbook belong to that well alone - hardcoding them would make every
 * other hole's bulk density quietly wrong. Caliper data is not persisted yet,
 * so bulk density reads "-" until it is. See the note under the table.
 */
/*
 * The fills are Final_Report's own, resolved from the workbook's theme
 * and tint rather than picked by eye. The marker cell takes the colour
 * at full strength and the row band the light version, which is what
 * ties a row to its band in the cross-section beside it.
 *
 *   Cement d1.8  lt2      #D0CECE / #F2F2F2
 *   Gel cement   accent1  #5B9BD5 / #DEEBF7
 *   Clay         accent6  #70AD47 / #E6F2DE
 *   Gravel       accent2  #ED7D31 / #FAEBDE
 */
const FILLING_ZONES = [
  {
    key: "headCement",
    marker: "- 5 -",
    labelMn: "Цемент",
    labelEn: "Cement d1.8",
    phaseName: "Head Cement",
    densityKgPerM3: 1176,
    markerFill: "#D0CECE",
    rowFill: "#F2F2F2",
  },
  {
    key: "gelCement",
    marker: "- 4 -",
    labelMn: "Шингэн цемент",
    labelEn: "Gel cement d1.5",
    phaseName: "Gel Cement",
    densityKgPerM3: 450,
    markerFill: "#5B9BD5",
    rowFill: "#DEEBF7",
  },
  {
    key: "cementPlug",
    marker: "- 3 -",
    labelMn: "Цемент",
    labelEn: "Cement d1.8",
    phaseName: "Cement",
    densityKgPerM3: 1176,
    markerFill: "#D0CECE",
    rowFill: "#F2F2F2",
  },
  {
    key: "clay",
    marker: "- 2 -",
    labelMn: "Шавар",
    labelEn: "Clay",
    phaseName: "Clay Plug",
    densityKgPerM3: 1250,
    markerFill: "#70AD47",
    rowFill: "#E6F2DE",
  },
  {
    key: "gravel",
    marker: "- 1 -",
    labelMn: "Хайрга",
    labelEn: "Gravel",
    phaseName: "Gravel",
    densityKgPerM3: 1388.888888888889,
    markerFill: "#ED7D31",
    rowFill: "#FAEBDE",
  },
] as const;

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
   * Zone boundaries, surface downwards. Each zone ends where the next begins,
   * so a missing depth breaks only the two thicknesses that touch it.
   * The top of the hole is the head cement, which the sheet fixes at 5 m.
   */
  const HEAD_CEMENT_BASE_M = 5;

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

  /** The depth each zone runs from and to, in the order they are listed. */
  function zoneRange(key: string): {
    top: number | null;
    bottom: number | null;
  } {
    switch (key) {
      case "headCement":
        return { top: 0, bottom: HEAD_CEMENT_BASE_M };
      case "gelCement":
        return {
          top: HEAD_CEMENT_BASE_M,
          bottom: boundaries.cementPlugTop,
        };
      case "cementPlug":
        return { top: boundaries.cementPlugTop, bottom: boundaries.clayTop };
      case "clay":
        return { top: boundaries.clayTop, bottom: boundaries.gravelTop };
      case "gravel":
        return { top: boundaries.gravelTop, bottom: boundaries.screenBottom };
      default:
        return { top: null, bottom: null };
    }
  }

  /*
   * The annulus the theoretical volumes are measured in.
   *
   * Completion_Instru!R7 is the open hole, R8 and R9 the upper and lower
   * casing, L21 the depth the lower casing starts at. The casing figures
   * come from the OUTSIDE diameter, looked up from the nominal DN - they
   * are different numbers, and using the DN understates every volume.
   */
  const annulusGeometry = useMemo(() => {
    const reamingDiameter = diameters.find(
      (item) => item.id === generalInfo?.reamingDiameterId,
    );

    const drillingDiameter = diameters.find(
      (item) => item.id === generalInfo?.diameterId,
    );

    const holeMm =
      diameterToMm(reamingDiameter, convertInchToMm) ??
      diameterToMm(drillingDiameter, convertInchToMm);

    const upperOd = outsideDiameterForDn(
      generalInfo?.nominalDiameterUpperCasing,
      tubingSizes,
    );

    const lowerOd = outsideDiameterForDn(
      generalInfo?.nominalDiameterLowerCasing,
      tubingSizes,
    );

    if (!holeMm || !upperOd) return null;

    return {
      holeLitresPerMetre: litresPerMetre(holeMm),
      upperCasingLitresPerMetre: litresPerMetre(upperOd),
      lowerCasingLitresPerMetre: litresPerMetre(lowerOd ?? upperOd),
      /*
       * The sheet uses 1000 as the no-crossover sentinel: deeper than
       * any hole, so the whole string counts as upper casing.
       */
      crossoverDepthM: generalInfo?.isCrossoverReducer
        ? (crossoverDepthFromIntervals(
            activeTubingInstruction?.intervals ?? [],
            CROSSOVER_TUBE_TYPE_ID,
          ) ?? 1000)
        : 1000,
    };
  }, [diameters, tubingSizes, generalInfo, activeTubingInstruction]);

  /**
   * The Theoretical column: how much the hole should have taken, from
   * Completion_Instru!P15, P21, P28, P34 and P39.
   *
   * Blank when the geometry is incomplete, because a volume computed
   * from a guessed diameter is worse than no volume.
   */
  function theoreticalVolumeLitres(key: string): number | null {
    if (!annulusGeometry) return null;

    const { top, bottom } = zoneRange(key);
    if (top === null || bottom === null) return null;

    // The gravel pack is the one zone that runs past the casing shoe,
    // where there is no casing and the full bore counts (P39).
    if (key === "gravel") {
      const shoe = activeTubingInstruction?.tubingBottomDepth ?? null;

      /*
       * Reaming depth first, as before. Behind it the hole's final
       * depth, which is now acQuire's collar MaxDepth rather than the
       * sheet's retired finalDepthInstruction column. Kept identical
       * to the Summary's own fallback in summaryRow.ts, so the two
       * pages cannot report different gravel.
       *
       * `??` throughout: a bottom of 0 is a reading, not a blank.
       */
      const holeBottom =
        generalInfo?.reamingDepthInstruction ?? hole?.maxDepth ?? null;

      if (shoe !== null && holeBottom !== null) {
        return gravelVolumeLitres(top, shoe, holeBottom, annulusGeometry);
      }
    }

    return annulusVolumeLitres(top, bottom, annulusGeometry);
  }

  function theoreticalWeightKg(key: string): number | null {
    const zone = FILLING_ZONES.find((item) => item.key === key);
    if (!zone) return null;

    return weightKg(theoreticalVolumeLitres(key), {
      kgPerCubicMetre: zone.densityKgPerM3,
      kgPerBag: null,
    });
  }

  /*
   * The caliper log for this hole, which the bulk density below is
   * measured against. A hole with no import simply leaves that column
   * blank, exactly as it did before.
   */
  const { rows: caliperRows } = useCaliper({}, hole?.holeId);

  /*
   * A row with no depth cannot be placed on the log, so it is dropped
   * rather than being counted at depth zero.
   */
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

  /**
   * The casing standing in one zone, in litres.
   *
   * This was a single rate for the whole string taken from the nominal
   * DN, which understated the casing by about a fifth (DN100 is OD113)
   * and ignored the crossover entirely. It now uses the same
   * two-diameter split against the same outside diameters as the
   * theoretical column beside it.
   */
  function casingVolumeIn(topM: number, bottomM: number): number {
    if (!annulusGeometry) return 0;

    return casingVolumeBetween({
      topM,
      bottomM,
      upperCasingLitresPerMetre: annulusGeometry.upperCasingLitresPerMetre,
      lowerCasingLitresPerMetre: annulusGeometry.lowerCasingLitresPerMetre,
      crossoverDepthM: annulusGeometry.crossoverDepthM,
    });
  }

  /** The caliper-measured annulus of one zone, casing taken out. */
  function caliperZoneVolumeFor(range: {
    top: number | null;
    bottom: number | null;
  }): number | null {
    if (range.top === null || range.bottom === null) return null;

    return caliperZoneVolume({
      readings: caliperReadings,
      zoneTopM: range.top,
      zoneBottomM: range.bottom,
      casingVolumeLitres: casingVolumeIn(range.top, range.bottom),
    });
  }

  const zones = useMemo(
    () =>
      FILLING_ZONES.map((zone) => {
        const phase = findPhaseByName(completionPhases, zone.phaseName);

        const realisedWeightKg = weightByPhase(
          derivedEntries,
          phase?.id ?? null,
        );

        const realisedVolume = volumeLitres(
          realisedWeightKg,
          zone.densityKgPerM3,
        );

        const range = zoneRange(zone.key);

        return {
          ...zone,
          realisedWeightKg,
          realisedVolumeLitres: realisedVolume,
          /*
           * Realised volume over the annulus the caliper actually
           * measured for this interval, which is the masterfile's
           * S18 = S16/'99_Reference_Tables'!H44.
           *
           * This column was blank for as long as there was no stored
           * caliper log to divide by; now that there is one, it fills
           * in. Still null for a hole with no caliper import, which is
           * the honest answer rather than a figure to trust.
           */
          caliperVolumeLitres: caliperZoneVolumeFor(range),
          bulkDensity: bulkDensity(realisedVolume, caliperZoneVolumeFor(range)),
          theoreticalVolumeLitres: theoreticalVolumeLitres(zone.key),
          theoreticalWeightKg: theoreticalWeightKg(zone.key),
          topM: range.top,
          bottomM: range.bottom,
          thicknessM: thickness(range.top, range.bottom),
        };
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
      (theoreticalWeightKg("headCement") ?? 0) +
      (theoreticalWeightKg("gelCement") ?? 0) +
      (theoreticalWeightKg("cementPlug") ?? 0),
    cementRealisedKg: zones
      .filter((zone) => zone.key !== "clay" && zone.key !== "gravel")
      .reduce((total, zone) => total + (zone.realisedWeightKg ?? 0), 0),
    clayProjectKg: theoreticalWeightKg("clay"),
    clayRealisedKg:
      zones.find((zone) => zone.key === "clay")?.realisedWeightKg ?? null,
    gravelProjectKg: theoreticalWeightKg("gravel"),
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
