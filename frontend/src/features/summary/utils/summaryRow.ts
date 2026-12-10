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
  caliperZoneVolume,
  casingVolumeBetween,
  diameterToMm,
  outsideDiameterForDn,
} from "#features/well-diagram/utils/casingVolume.ts";

import {
  annulusVolumeLitres,
  gravelVolumeLitres,
  litresPerMetre,
  weightKg,
  type AnnulusGeometry,
} from "#features/final-report/utils/completionVolumes.ts";

import { convertInchToMm } from "#shared/utils/diameterConverter.ts";

import { deriveZoneBoundaries } from "#features/final-report/utils/zoneBoundaries.ts";

import type {
  CompletionPhase,
  Diameter,
  Drillhole,
  KeyValuePair,
  Project,
  TubingSize,
} from "#shared/types/common.types.ts";

import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import type { TubingInstructionModel } from "#features/tubing-instruction/types.ts";
import type { CompletionInstructionModel } from "#features/completion-instruction/types.ts";
import type { InputReportModel } from "#features/input-report/types.ts";
import type { LogCompletionModel } from "#features/log-completion/types.ts";
import type { CaliperLogModel } from "#features/caliper/types.ts";

const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;
const MILLISECONDS_PER_HOUR = 1000 * 60 * 60;

/** The crossover joint's equipment id, as CaliperPage and the Final Report use it. */
const CROSSOVER_TUBE_TYPE_ID = "2";

/**
 * The head cement's foot, which the masterfile fixes at 5 m rather than
 * reading from a depth. Same constant the Final Report uses.
 */
const HEAD_CEMENT_BASE_M = 5;

/** The five filling zones, named as the Final Report names them. */
type ZoneKey = "gravel" | "clay" | "cementPlug" | "gelCement" | "headCement";

/**
 * Bulk densities, in kg per cubic metre, from 99_Reference_Tables
 * F20:F23. Shared with the Final Report's FILLING_ZONES; a second set
 * of numbers here would eventually disagree with that page.
 */
const DENSITY_KG_PER_M3: Record<ZoneKey, number> = {
  gravel: 1388.888888888889,
  clay: 1250,
  cementPlug: 1176,
  gelCement: 450,
  headCement: 1176,
};

/** Everything the loader gathers for one hole. Any sheet may be absent. */
export type SummarySources = {
  project: Project;
  hole: Drillhole;

  generalInfo: GeneralInfo | null;
  tubing: TubingInstructionModel | null;
  completion: CompletionInstructionModel | null;
  inputReport: InputReportModel | null;
  logCompletion: LogCompletionModel | null;
  caliper: CaliperLogModel | null;
};

/** The reference lists needed to turn stored ids into names and sizes. */
export type SummaryReference = {
  rigs: KeyValuePair[];
  subcontractors: KeyValuePair[];
  suppliers: KeyValuePair[];
  screenMaterials: KeyValuePair[];
  gravelSizes: KeyValuePair[];
  clayPlugTypes: KeyValuePair[];
  completionPhases: CompletionPhase[];
  diameters: Diameter[];
  tubingSizes: TubingSize[];
};

/**
 * One filling material's block. The workbook repeats a subset of these
 * columns for each of the five materials - gravel has no curing column,
 * head cement has no time column, and only the cements carry a density
 * - so every field is here and the column list picks what each group
 * actually shows.
 */
export type SummaryFilling = {
  /** Product name, where the record names one. */
  type: string | null;
  /** What the hole should have taken, at bit gauge. */
  theoreticalKg: number | null;
  /** What the hole should have taken, measured by the caliper. */
  caliperKg: number | null;
  /** What was actually logged in. */
  usedKg: number | null;
  /** As mixed, for the cements. */
  density: number | null;
  /**
   * Zone thickness in metres. For gravel this is the pack's rise above
   * the top of the screen, which is the workbook's "Above Screens".
   */
  thicknessM: number | null;
  /** Hours spent placing it. */
  timeH: number | null;
  /** Hours of the standby that follows - swelling, or cement setting. */
  curingH: number | null;
};

export type SummaryRow = {
  /** Position in the listing, 1 based. The workbook's drilling sequence. */
  sequence: number;

  projectId: string;
  wellId: string;
  type: string | null;
  purpose: string | null;

  // Drilling -------------------------------------------------------------
  startDateTime: string | null;
  endDateTime: string | null;
  durationDays: number | null;
  driller: string | null;
  rig: string | null;
  projectDepthM: number | null;
  finalDepthM: number | null;
  hasCore: boolean | null;
  /** Fraction, not percent. Nothing records this yet. */
  coreRecovery: number | null;
  /** Fraction, not percent. */
  finalDeviation: number | null;

  theoreticalHoleVolumeL: number | null;
  caliperHoleVolumeL: number | null;
  /** Caliper over theoretical, as a fraction. The workbook's "%". */
  holeVolumeExcess: number | null;

  // Casing and screen ----------------------------------------------------
  casingDepthM: number | null;
  casingDn: number | null;
  casingType: string | null;
  crossoverTopM: number | null;
  screenType: string | null;
  /** The workbook's "Setller (m)", written as "top-bottom". */
  settler: string | null;
  annularVolumeM3: number | null;
  casingTimeH: number | null;
  injectionRodsTimeH: number | null;
  loggingPhase2H: number | null;

  // Filling --------------------------------------------------------------
  gravel: SummaryFilling;
  clayPlug: SummaryFilling;
  cementPlug: SummaryFilling;
  gelCement: SummaryFilling;
  headCement: SummaryFilling;

  // Circulation ----------------------------------------------------------
  circulationTimeH: number | null;
  circulationVolumeM3: number | null;
  /** Circulated volume as a multiple of the hole's own volume. */
  circulationWellVolumes: number | null;
  circulationWaterQuality: string | null;

  // Development ----------------------------------------------------------
  developmentDate: string | null;
  pressureBar: number | null;
  airPipeDepthM: number | null;
  flowRateM3h: number | null;
  developmentDurationH: number | null;
  waterQuality: string | null;
  ecMsCm: number | null;
  ph: number | null;
  decanterM: number | null;

  // Logging phase 4 ------------------------------------------------------
  // Recorded on the Input Report, which is where the post-completion
  // logging run belongs alongside the development runs.
  loggingPhase4Date: string | null;
  loggingPhase4Spr: number | null;
  loggingPhase4Dll3: number | null;

  /**
   * Whether the hole and casing diameters needed for the Theoretical
   * columns were both available. False means every Theoretical figure
   * on this row is blank for want of a diameter, not for want of work.
   */
  hasAnnulusGeometry: boolean;

  /**
   * Which sheets were found. The page greys a row that is mostly empty
   * rather than letting it read as a well with no data recorded.
   */
  present: {
    generalInfo: boolean;
    tubing: boolean;
    completion: boolean;
    inputReport: boolean;
    logCompletion: boolean;
    caliper: boolean;
  };
};

function nameById(
  list: KeyValuePair[],
  id: string | null | undefined,
): string | null {
  if (!id) return null;

  return list.find((item) => item.id === id)?.name ?? null;
}

/** Zero folded to null, so an untouched total reads blank not "0". */
function blankIfZero(value: number): number | null {
  return value > 0 ? value : null;
}

/** As blankIfZero, for a value that may already be null. */
function blankIfZeroOrNull(value: number | null): number | null {
  return value !== null && value > 0 ? value : null;
}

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

/**
 * The caliper log's readings with the cumulative volume each carries.
 *
 * Column D of the masterfile's caliper sheet, counted from the bottom
 * of the hole upwards, so the difference between two depths is the
 * borehole volume between them. The stored model keeps only depth and
 * caliper, so this is recomputed rather than read back.
 */
export function caliperReadingsWithVolume(
  caliper: CaliperLogModel | null,
): { depth: number; cumulativeVolume: number | null }[] {
  if (!caliper || caliper.readings.length === 0) return [];

  const sorted = [...caliper.readings].sort(
    (first, second) => first.depth - second.depth,
  );

  const stepVolumes = sorted.map((reading, index) => {
    if (index === 0) return 0;

    const previous = sorted[index - 1];

    if (reading.caliper === null || reading.caliper <= 0) return 0;

    return (
      (reading.depth - previous.depth) *
      Math.PI *
      (reading.caliper / 2000) ** 2 *
      1000
    );
  });

  const cumulative = new Array<number>(sorted.length).fill(0);

  let running = 0;

  for (let index = sorted.length - 1; index >= 0; index -= 1) {
    running += stepVolumes[index];
    cumulative[index] = running;
  }

  return sorted.map((reading, index) => ({
    depth: reading.depth,
    cumulativeVolume: cumulative[index],
  }));
}

/** The hole's measured volume: the cumulative total at the surface. */
export function caliperVolumeLitres(
  caliper: CaliperLogModel | null,
): number | null {
  const readings = caliperReadingsWithVolume(caliper);

  if (readings.length === 0) return null;

  return blankIfZero(readings[0].cumulativeVolume ?? 0);
}

/** Total thickness of every zone of one material type, in metres. */
export function fillingThickness(
  completion: CompletionInstructionModel | null,
  materialType: string,
): number | null {
  if (!completion) return null;

  const zones = completion.fillingMaterials.filter(
    (material) =>
      material.materialType === materialType &&
      material.fromDepth !== null &&
      material.toDepth !== null,
  );

  if (zones.length === 0) return null;

  return zones.reduce(
    (total, zone) =>
      total + Math.abs((zone.toDepth ?? 0) - (zone.fromDepth ?? 0)),
    0,
  );
}

/** The depth of the top of the crossover joint, where the string has one. */
export function crossoverTopDepth(
  tubing: TubingInstructionModel | null,
): number | null {
  const joint = tubing?.intervals.find(
    (interval) => interval.tubeTypeId === CROSSOVER_TUBE_TYPE_ID,
  );

  if (!joint || joint.totalLength === null) return null;

  // totalLength is the running depth at the joint's foot, so its head
  // is one joint length shallower.
  const top = joint.totalLength - joint.length;

  return top >= 0 ? top : null;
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

  const caliperHoleVolumeL = caliperVolumeLitres(caliper);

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

  const caliperReadings = caliperReadingsWithVolume(caliper);

  /**
   * The casing standing in one zone, in litres.
   *
   * This used to be a single rate for the whole string, taken from the
   * nominal DN. Both were wrong: a string with a crossover carries two
   * diameters, and DN is not OD - DN100 is OD113, and the areas go as
   * the square, so the casing came out about a fifth light and every
   * caliper-measured annulus correspondingly heavy.
   *
   * It now uses the same two-diameter split, against the same outside
   * diameters, that the theoretical side uses.
   */
  function casingVolumeIn(topM: number, bottomM: number): number {
    if (!annulusGeometry) return 0;

    return casingVolumeBetween({
      topM,
      bottomM,
      upperCasingLitresPerMetre: annulusGeometry.upperCasingLitresPerMetre,
      lowerCasingLitresPerMetre: annulusGeometry.lowerCasingLitresPerMetre,
      crossoverDepthM: annulusGeometry.crossoverDepthM,
      casingBottomDepthM: annulusGeometry.casingBottomDepthM,
    });
  }

  /** The depths each zone runs between, shallow end first. */
  function rangeOf(key: ZoneKey): {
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
    }
  }

  function theoreticalVolumeOf(key: ZoneKey): number | null {
    if (!annulusGeometry) return null;

    const { top, bottom } = rangeOf(key);
    if (top === null || bottom === null) return null;

    /*
     * The gravel pack is the one zone that runs past the casing shoe,
     * where there is no casing in the way and the full bore counts.
     */
    if (key === "gravel") {
      const shoe = tubing?.tubingBottomDepth ?? null;

      /*
       * A reamed hole's bottom is its reaming depth, which is still
       * recorded on the sheet. Behind it sits the hole's final depth,
       * which now comes from acQuire's collar MaxDepth rather than from
       * the retired finalDepthInstruction column.
       *
       * `??` throughout, never `||`: a bottom of 0 is a real - if odd
       * - reading, and falling through it to the next candidate would
       * silently deepen the hole.
       */
      const holeBottom =
        generalInfo?.reamingDepthInstruction ?? hole.maxDepth ?? null;

      if (shoe !== null && holeBottom !== null) {
        return gravelVolumeLitres(top, shoe, holeBottom, annulusGeometry);
      }
    }

    return annulusVolumeLitres(top, bottom, annulusGeometry);
  }

  function caliperVolumeOf(key: ZoneKey): number | null {
    const { top, bottom } = rangeOf(key);

    if (top === null || bottom === null) return null;

    return caliperZoneVolume({
      readings: caliperReadings,
      zoneTopM: top,
      zoneBottomM: bottom,
      casingVolumeLitres: casingVolumeIn(top, bottom),
    });
  }

  function thicknessOf(key: ZoneKey): number | null {
    const { top, bottom } = rangeOf(key);

    if (top !== null && bottom !== null && bottom > top) return bottom - top;

    // Nothing logged yet, so fall back to what was instructed.
    const materialType =
      key === "cementPlug" ? "cement" : key === "headCement" ? null : key;

    return materialType ? fillingThickness(completion, materialType) : null;
  }

  function buildFilling(
    key: ZoneKey,
    spec: {
      phaseName: string;
      curingPhaseName?: string;
      type?: string | null;
      density?: number | null;
      /** Gravel reports its rise above the screen, not a zone thickness. */
      thicknessM?: number | null;
    },
  ): SummaryFilling {
    const density = DENSITY_KG_PER_M3[key];

    return {
      type: spec.type ?? null,
      /*
       * A zone whose top and bottom meet has no volume, and a 0 kg
       * reading there would be mistaken for a measurement. Folded to
       * blank, as every other total on this row is.
       */
      theoreticalKg: blankIfZeroOrNull(
        weightKg(theoreticalVolumeOf(key), {
          kgPerCubicMetre: density,
          kgPerBag: null,
        }),
      ),
      caliperKg: blankIfZeroOrNull(
        weightKg(caliperVolumeOf(key), {
          kgPerCubicMetre: density,
          kgPerBag: null,
        }),
      ),
      usedKg: phaseWeight(spec.phaseName),
      density: spec.density ?? null,
      thicknessM:
        spec.thicknessM !== undefined ? spec.thicknessM : thicknessOf(key),
      timeH: phaseHours(spec.phaseName),
      curingH: spec.curingPhaseName ? phaseHours(spec.curingPhaseName) : null,
    };
  }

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
