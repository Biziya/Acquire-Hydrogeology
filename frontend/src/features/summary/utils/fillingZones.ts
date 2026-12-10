// The five filling zones of the Summary row: where each one runs, what
// it should have taken at bit gauge and by the caliper, and what was
// logged into it.

import {
  caliperZoneVolume,
  casingVolumeBetween,
} from "#features/well-diagram/utils/casingVolume.ts";

import {
  annulusVolumeLitres,
  gravelVolumeLitres,
  weightKg,
  type AnnulusGeometry,
} from "#features/final-report/utils/completionVolumes.ts";

import type { ZoneBoundaries } from "#features/final-report/utils/zoneBoundaries.ts";

import type { Drillhole } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import type { TubingInstructionModel } from "#features/tubing-instruction/types.ts";
import type { CompletionInstructionModel } from "#features/completion-instruction/types.ts";

import type { SummaryFilling } from "./summaryRowTypes.ts";
import { blankIfZeroOrNull } from "./summaryValues.ts";

/** The crossover joint's equipment id, as CaliperPage and the Final Report use it. */
export const CROSSOVER_TUBE_TYPE_ID = "2";

/**
 * The head cement's foot, which the masterfile fixes at 5 m rather than
 * reading from a depth. Same constant the Final Report uses.
 */
export const HEAD_CEMENT_BASE_M = 5;

/** The five filling zones, named as the Final Report names them. */
export type ZoneKey =
  "gravel" | "clay" | "cementPlug" | "gelCement" | "headCement";

/**
 * Bulk densities, in kg per cubic metre, from 99_Reference_Tables
 * F20:F23. Shared with the Final Report's FILLING_ZONES; a second set
 * of numbers here would eventually disagree with that page.
 */
export const DENSITY_KG_PER_M3: Record<ZoneKey, number> = {
  gravel: 1388.888888888889,
  clay: 1250,
  cementPlug: 1176,
  gelCement: 450,
  headCement: 1176,
};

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

/** Everything the zone builders read from the hole being summarised. */
export type FillingBuilderContext = {
  annulusGeometry: AnnulusGeometry | null;
  boundaries: ZoneBoundaries;
  hole: Drillhole;
  generalInfo: GeneralInfo | null;
  tubing: TubingInstructionModel | null;
  completion: CompletionInstructionModel | null;
  caliperReadings: { depth: number; cumulativeVolume: number | null }[];
  phaseHours: (name: string) => number | null;
  phaseWeight: (name: string) => number | null;
};

/** Builds one filling block per zone, against one hole's geometry. */
export function createFillingBuilder({
  annulusGeometry,
  boundaries,
  hole,
  generalInfo,
  tubing,
  completion,
  caliperReadings,
  phaseHours,
  phaseWeight,
}: FillingBuilderContext) {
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

  return buildFilling;
}
