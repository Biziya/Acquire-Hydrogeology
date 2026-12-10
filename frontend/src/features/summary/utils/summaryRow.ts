// src/utils/summaryRow.ts
//
// One row of the Summary sheet: everything the workbook's "following"
// tab tracks for a single well, gathered from the six sheets the app
// already holds.
//
// This covers the workbook's columns A to BW - Well ID, Drilling,
// Completion (Casing/Screen, Gravel, Clay plug, Cement plug,
// Circulation, Gel Cement, Head cementing), Development and Logging
// Phase 4. The Tests group, BY to CS, is deliberately absent: nothing
// in this application records a step drawdown, a pumping test, a
// flowmeter run or an injection test.
//
// Where a figure is also computed by the Final Report, the same helper
// is called rather than a second copy of the arithmetic, so the two
// pages cannot drift apart.
//
// Everything here is a read. Nothing is persisted, and nothing in this
// file imports React, so it can be unit tested directly.

import {
  deriveEntries,
  findPhaseByName,
  hoursByPhase,
  weightByPhase,
} from "#features/log-completion/utils/completionCalculations.ts";

import { calculateTheoreticalVolume } from "#features/caliper/utils/caliperCalculations.ts";

import {
  diameterToMm,
  outsideDiameterForDn,
} from "#features/well-diagram/utils/casingVolume.ts";

import {
  litresPerMetre,
  type AnnulusGeometry,
} from "#features/final-report/utils/completionVolumes.ts";

import { convertInchToMm } from "#shared/utils/diameterConverter.ts";

import { deriveZoneBoundaries } from "#features/final-report/utils/zoneBoundaries.ts";

import type {
  SummaryReference,
  SummaryRow,
  SummarySources,
} from "./summaryRowTypes.ts";
import { blankIfZero, nameById } from "./summaryValues.ts";
import {
  caliperReadingsWithVolume,
  volumeAtSurface,
} from "./caliperVolume.ts";
import { createFillingBuilder, crossoverTopDepth } from "./fillingZones.ts";

const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;
const MILLISECONDS_PER_HOUR = 1000 * 60 * 60;

/** Days between two timestamps, or null when either end is missing. */
export function daysBetween(
  from: string | null | undefined,
  to: string | null | undefined,
): number | null {
  if (!from || !to) return null;

  const start = new Date(from).getTime();
  const end = new Date(to).getTime();

  if (Number.isNaN(start) || Number.isNaN(end)) return null;

  return (end - start) / MILLISECONDS_PER_DAY;
}

/* ------------------------------------------------------------------ */
/* The row                                                             */
/* ------------------------------------------------------------------ */

/**
 * Folds every sheet held for one hole into a single row.
 *
 * Every field is optional at source, so each one falls back to null
 * independently: a hole with a tubing instruction but no caliper import
 * still reports its casing depth, and simply leaves the caliper-derived
 * weights blank.
 */
export function buildSummaryRow(
  sources: SummarySources,
  reference: SummaryReference,
  sequence: number,
): SummaryRow {
  const {
    project,
    hole,
    generalInfo,
    tubing,
    completion,
    inputReport,
    logCompletion,
    caliper,
  } = sources;

  const entries = deriveEntries(logCompletion?.entries ?? []);
  const phases = reference.completionPhases;

  const phaseHours = (name: string): number | null => {
    const phase = findPhaseByName(phases, name);
    if (!phase) return null;

    return blankIfZero(hoursByPhase(entries, phase.id));
  };

  const phaseWeight = (name: string): number | null => {
    const phase = findPhaseByName(phases, name);
    if (!phase) return null;

    return blankIfZero(weightByPhase(entries, phase.id));
  };

  /* ---------------- Drilling ---------------- */

  const finalDepthM = inputReport?.finalDepthM ?? caliper?.finalDepthM ?? null;

  const theoreticalHoleVolumeL = calculateTheoreticalVolume(
    caliper?.bitDiameterMm ?? null,
    caliper?.finalDepthM ?? finalDepthM,
  );

  // Sorted and summed once; the filling zones below read the same readings.
  const caliperReadings = caliperReadingsWithVolume(caliper);
  const caliperHoleVolumeL = volumeAtSurface(caliperReadings);

  const holeVolumeExcess =
    theoreticalHoleVolumeL && caliperHoleVolumeL
      ? (caliperHoleVolumeL - theoreticalHoleVolumeL) / theoreticalHoleVolumeL
      : null;

  /*
   * The sheet reports deviation as a fraction of the hole's own depth,
   * which is what makes a 1.7 m wander at 165 m read as about 1%. The
   * input report stores the wander itself, in metres at the screen.
   */
  const finalDeviation =
    inputReport?.deviationScreenM != null && finalDepthM
      ? inputReport.deviationScreenM / finalDepthM
      : null;

  /* ---------------- Geometry for the theoretical weights ---------------- */

  const boundaries = deriveZoneBoundaries({
    report: inputReport,
    materials: completion?.fillingMaterials ?? [],
    screenTopDepth: tubing?.screenTopDepth ?? null,
    screenBottomDepth: tubing?.screenBottomDepth ?? null,
  });

  const holeMm =
    diameterToMm(
      reference.diameters.find(
        (item) => item.id === generalInfo?.reamingDiameterId,
      ),
      convertInchToMm,
    ) ??
    diameterToMm(
      reference.diameters.find((item) => item.id === generalInfo?.diameterId),
      convertInchToMm,
    );

  const upperOd = outsideDiameterForDn(
    generalInfo?.nominalDiameterUpperCasing,
    reference.tubingSizes,
  );

  const lowerOd = outsideDiameterForDn(
    generalInfo?.nominalDiameterLowerCasing,
    reference.tubingSizes,
  );

  const annulusGeometry: AnnulusGeometry | null =
    holeMm && upperOd
      ? {
          holeLitresPerMetre: litresPerMetre(holeMm),
          upperCasingLitresPerMetre: litresPerMetre(upperOd),
          lowerCasingLitresPerMetre: litresPerMetre(lowerOd ?? upperOd),
          casingBottomDepthM: tubing?.tubingBottomDepth ?? null,
          /*
           * 1000 is the sheet's no-crossover sentinel: deeper than any
           * hole, so the whole string counts as upper casing.
           */
          crossoverDepthM: generalInfo?.isCrossoverReducer
            ? (crossoverTopDepth(tubing) ?? 1000)
            : 1000,
        }
      : null;

  const buildFilling = createFillingBuilder({
    annulusGeometry,
    boundaries,
    hole,
    generalInfo,
    tubing,
    completion,
    caliperReadings,
    phaseHours,
    phaseWeight,
  });

  /* ---------------- Casing and screen ---------------- */

  const screenMaterial = nameById(
    reference.screenMaterials,
    generalInfo?.screenMaterialId,
  );

  const screenSlotMm = generalInfo?.screenSlot ?? null;

  /*
   * The workbook writes the screen as one string: "PVC DN80_0.5mm".
   * Built from whichever parts are known rather than printed as a
   * half-empty template.
   */
  const screenType =
    [
      screenMaterial,
      tubing?.diameterDn ? `DN${tubing.diameterDn}` : null,
      screenSlotMm !== null ? `${screenSlotMm}mm` : null,
    ]
      .filter(Boolean)
      .join(" ") || null;

  const settler =
    tubing?.screenTopDepth != null && tubing?.screenBottomDepth != null
      ? `${tubing.screenTopDepth}-${tubing.screenBottomDepth}`
      : null;

  const annularVolumeM3 =
    caliperHoleVolumeL !== null && caliper?.casingVolumeL != null
      ? (caliperHoleVolumeL - caliper.casingVolumeL) / 1000
      : null;

  const rodsIn = phaseHours("Injection Rods Run In Hole") ?? 0;
  const rodsOut = phaseHours("Injection Rod Pull Out Of Hole") ?? 0;

  /*
   * The gravel pack's rise above the top of the screen - the workbook's
   * "Above Screens (m)" - rather than the zone's full thickness.
   */
  const gravelAboveScreen =
    boundaries.screenTop !== null && boundaries.gravelTop !== null
      ? boundaries.screenTop - boundaries.gravelTop
      : null;

  /* ---------------- Circulation ---------------- */

  const circulationVolumeM3 = inputReport?.circulationVolumeM3 ?? null;

  const wellVolumeM3 = caliperHoleVolumeL
    ? caliperHoleVolumeL / 1000
    : theoreticalHoleVolumeL
      ? theoreticalHoleVolumeL / 1000
      : null;

  /* ---------------- Development ---------------- */

  /*
   * The workbook has one line per well and the input report one row per
   * run, so the first run supplies the readings and the runs together
   * supply the total duration - which is what "Duration (h)" means on a
   * well that was developed twice.
   */
  const developments = inputReport?.developments ?? [];
  const firstRun = developments[0] ?? null;

  const developmentDurationH = developments.reduce((total, run) => {
    if (!run.date || !run.startTime || !run.endTime) return total;

    const start = new Date(`${run.date}T${run.startTime}`).getTime();
    const end = new Date(`${run.date}T${run.endTime}`).getTime();

    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return total;

    return total + (end - start) / MILLISECONDS_PER_HOUR;
  }, 0);

  return {
    sequence,

    projectId: project.projectId,
    wellId: hole.holeId,
    type: hole.holePurpose ?? null,
    purpose: hole.subPurpose ?? null,

    startDateTime: inputReport?.drillingStartDateTime ?? null,
    endDateTime: inputReport?.drillingEndDateTime ?? null,
    durationDays: daysBetween(
      inputReport?.drillingStartDateTime,
      inputReport?.drillingEndDateTime,
    ),
    driller: nameById(reference.subcontractors, generalInfo?.subContractorId),
    rig: nameById(reference.rigs, generalInfo?.rigId),
    /*
     * The depth the hole was planned to, from the acQuire view rather
     * than from the sheet's retired finalDepthInstruction column.
     * `finalDepthM` below is the depth it actually reached.
     */
    projectDepthM: hole.maxDepth ?? null,
    finalDepthM,
    hasCore: generalInfo?.isCoring ?? null,
    // No sheet records how much core came back up, so this stays blank.
    coreRecovery: null,
    finalDeviation,

    theoreticalHoleVolumeL,
    caliperHoleVolumeL,
    holeVolumeExcess,

    casingDepthM: tubing?.tubingBottomDepth ?? null,
    casingDn: tubing?.diameterDn ?? null,
    // The sheet names the casing by who supplied it ("Stuwa").
    casingType: nameById(
      reference.suppliers,
      generalInfo?.upperCasingSupplierId,
    ),
    crossoverTopM: crossoverTopDepth(tubing),
    screenType,
    settler,
    annularVolumeM3,
    casingTimeH: phaseHours("Casing Run In Hole"),
    injectionRodsTimeH: blankIfZero(rodsIn + rodsOut),
    loggingPhase2H: phaseHours("Logging Phase 2"),

    gravel: buildFilling("gravel", {
      phaseName: "Gravel",
      type: nameById(reference.gravelSizes, generalInfo?.gravelSizeId),
      thicknessM: gravelAboveScreen,
    }),

    clayPlug: buildFilling("clay", {
      phaseName: "Clay Plug",
      curingPhaseName: "Standby - Clay Plug curing",
      type: nameById(reference.clayPlugTypes, generalInfo?.clayPlugType),
    }),

    cementPlug: buildFilling("cementPlug", {
      phaseName: "Cement",
      curingPhaseName: "Standby - Cement curing",
      density: inputReport?.cementPlugDensity ?? null,
    }),

    gelCement: buildFilling("gelCement", {
      phaseName: "Gel Cement",
      density: inputReport?.gelCementDensity ?? null,
    }),

    headCement: buildFilling("headCement", {
      phaseName: "Head Cement",
      density: inputReport?.headCementDensity ?? null,
    }),

    circulationTimeH: phaseHours("Water Circulation"),
    circulationVolumeM3,
    circulationWellVolumes:
      circulationVolumeM3 !== null && wellVolumeM3
        ? circulationVolumeM3 / wellVolumeM3
        : null,
    circulationWaterQuality: inputReport?.waterQualityAfterCirculation || null,

    developmentDate: firstRun?.date ?? null,
    pressureBar: firstRun?.pressureBar ?? null,
    airPipeDepthM: firstRun?.columnDepthM ?? null,
    flowRateM3h: firstRun?.flowRateM3h ?? null,
    developmentDurationH: blankIfZero(developmentDurationH),
    waterQuality: firstRun?.waterQuality || null,
    ecMsCm: firstRun?.ecMsCm ?? null,
    ph: firstRun?.ph ?? null,
    decanterM: firstRun?.decenterM ?? null,

    hasAnnulusGeometry: annulusGeometry !== null,

    loggingPhase4Date: inputReport?.loggingPhase4Date ?? null,
    loggingPhase4Spr: inputReport?.loggingPhase4Spr ?? null,
    loggingPhase4Dll3: inputReport?.loggingPhase4Dll3 ?? null,

    present: {
      generalInfo: generalInfo !== null,
      tubing: tubing !== null,
      completion: completion !== null,
      inputReport: inputReport !== null,
      logCompletion: logCompletion !== null,
      caliper: caliper !== null,
    },
  };
}
