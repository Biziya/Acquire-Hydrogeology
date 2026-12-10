// The Final Report's domain maths: the annulus geometry, theoretical and
// caliper volumes, and the per-zone rows the sheet prints.
//
// Kept free of React and of .tsx imports so it can be unit tested directly.

import type {
  CompletionPhase,
  Diameter,
  Drillhole,
  TubingSize,
} from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import type { DerivedLogCompletionEntry } from "#features/log-completion/types.ts";
import type { TubingInstructionModel } from "#features/tubing-instruction/types.ts";

import {
  bulkDensity,
  findPhaseByName,
  thickness,
  volumeLitres,
  weightByPhase,
} from "#features/log-completion/utils/completionCalculations.ts";
import {
  caliperZoneVolume,
  casingVolumeBetween,
  crossoverDepthFromIntervals,
  diameterToMm,
  litresPerMetre,
  outsideDiameterForDn,
} from "#features/well-diagram/utils/casingVolume.ts";
import { convertInchToMm } from "#shared/utils/diameterConverter.ts";

import type { ZoneBoundaries } from "./zoneBoundaries.ts";
import {
  annulusVolumeLitres,
  gravelVolumeLitres,
  weightKg,
} from "./completionVolumes.ts";
import { FILLING_ZONES, zoneRange } from "./fillingZones.ts";

/** HG_REF_CasingEquipment row 2 is the crossover / reducer. */
export const CROSSOVER_TUBE_TYPE_ID = "2";

/*
 * The annulus the theoretical volumes are measured in.
 *
 * Completion_Instru!R7 is the open hole, R8 and R9 the upper and lower
 * casing, L21 the depth the lower casing starts at. The casing figures
 * come from the OUTSIDE diameter, looked up from the nominal DN - they
 * are different numbers, and using the DN understates every volume.
 */
export function buildAnnulusGeometry({
  diameters,
  tubingSizes,
  generalInfo,
  activeTubingInstruction,
}: {
  diameters: readonly Diameter[];
  tubingSizes: readonly TubingSize[];
  generalInfo: GeneralInfo | null;
  activeTubingInstruction: Pick<TubingInstructionModel, "intervals"> | null;
}) {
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
}

export type FinalReportAnnulusGeometry = ReturnType<
  typeof buildAnnulusGeometry
>;

/** What the theoretical column of every zone is computed from. */
export type TheoreticalZoneInputs = {
  boundaries: ZoneBoundaries;
  annulusGeometry: FinalReportAnnulusGeometry;
  activeTubingInstruction: Pick<
    TubingInstructionModel,
    "tubingBottomDepth"
  > | null;
  generalInfo: Pick<GeneralInfo, "reamingDepthInstruction"> | null;
  hole: Pick<Drillhole, "maxDepth"> | null;
};

/**
 * The Theoretical column: how much the hole should have taken, from
 * Completion_Instru!P15, P21, P28, P34 and P39.
 *
 * Blank when the geometry is incomplete, because a volume computed
 * from a guessed diameter is worse than no volume.
 */
export function theoreticalVolumeLitres(
  key: string,
  {
    boundaries,
    annulusGeometry,
    activeTubingInstruction,
    generalInfo,
    hole,
  }: TheoreticalZoneInputs,
): number | null {
  if (!annulusGeometry) return null;

  const { top, bottom } = zoneRange(key, boundaries);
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

export function theoreticalWeightKg(
  key: string,
  inputs: TheoreticalZoneInputs,
): number | null {
  const zone = FILLING_ZONES.find((item) => item.key === key);
  if (!zone) return null;

  return weightKg(theoreticalVolumeLitres(key, inputs), {
    kgPerCubicMetre: zone.densityKgPerM3,
    kgPerBag: null,
  });
}

/** One caliper reading the zone volumes are measured against. */
export type CaliperReading = { depth: number; cumulativeVolume: number | null };

/*
 * A row with no depth cannot be placed on the log, so it is dropped
 * rather than being counted at depth zero.
 */
export function toCaliperReadings(
  caliperRows: readonly {
    depth: number | null;
    cumulativeVolume: number | null;
  }[],
): CaliperReading[] {
  return caliperRows
    .filter((row): row is typeof row & { depth: number } => row.depth !== null)
    .map((row) => ({
      depth: row.depth,
      cumulativeVolume: row.cumulativeVolume,
    }));
}

/**
 * The casing standing in one zone, in litres.
 *
 * This was a single rate for the whole string taken from the nominal
 * DN, which understated the casing by about a fifth (DN100 is OD113)
 * and ignored the crossover entirely. It now uses the same
 * two-diameter split against the same outside diameters as the
 * theoretical column beside it.
 */
export function casingVolumeInAnnulus(
  annulusGeometry: FinalReportAnnulusGeometry,
  topM: number,
  bottomM: number,
): number {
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
export function caliperZoneVolumeFor(
  range: {
    top: number | null;
    bottom: number | null;
  },
  caliperReadings: readonly CaliperReading[],
  casingVolumeIn: (topM: number, bottomM: number) => number,
): number | null {
  if (range.top === null || range.bottom === null) return null;

  return caliperZoneVolume({
    readings: caliperReadings,
    zoneTopM: range.top,
    zoneBottomM: range.bottom,
    casingVolumeLitres: casingVolumeIn(range.top, range.bottom),
  });
}

/** Every filling zone with its realised, caliper and theoretical figures. */
export function buildFinalReportZones({
  completionPhases,
  derivedEntries,
  caliperReadings,
  casingVolumeIn,
  theoretical,
}: {
  completionPhases: CompletionPhase[];
  derivedEntries: DerivedLogCompletionEntry[];
  caliperReadings: readonly CaliperReading[];
  casingVolumeIn: (topM: number, bottomM: number) => number;
  theoretical: TheoreticalZoneInputs;
}) {
  return FILLING_ZONES.map((zone) => {
    const phase = findPhaseByName(completionPhases, zone.phaseName);

    const realisedWeightKg = weightByPhase(derivedEntries, phase?.id ?? null);

    const realisedVolume = volumeLitres(realisedWeightKg, zone.densityKgPerM3);

    const range = zoneRange(zone.key, theoretical.boundaries);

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
      caliperVolumeLitres: caliperZoneVolumeFor(
        range,
        caliperReadings,
        casingVolumeIn,
      ),
      bulkDensity: bulkDensity(
        realisedVolume,
        caliperZoneVolumeFor(range, caliperReadings, casingVolumeIn),
      ),
      theoreticalVolumeLitres: theoreticalVolumeLitres(zone.key, theoretical),
      theoreticalWeightKg: theoreticalWeightKg(zone.key, theoretical),
      topM: range.top,
      bottomM: range.bottom,
      thicknessM: thickness(range.top, range.bottom),
    };
  });
}
