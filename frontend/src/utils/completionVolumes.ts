// src/utils/completionVolumes.ts
//
// The theoretical quantities behind the Completion and Final reports,
// taken from Completion_Instru's P column.
//
// Kept free of imports beyond its sibling volume helper, so it can be
// unit tested directly against the masterfile's own numbers.

import { casingVolumeBetween } from "./casingVolume.ts";

/** Litres held by one metre of pipe or hole of the given diameter. */
export function litresPerMetre(diameterMm: number): number {
  return Math.PI * (diameterMm / 2000) ** 2 * 1000;
}

export type AnnulusGeometry = {
  /** Litres per metre of the open hole. Completion_Instru!R7. */
  holeLitresPerMetre: number;
  /** Litres per metre of the upper casing. R8. */
  upperCasingLitresPerMetre: number;
  /** Litres per metre of the lower casing. R9. */
  lowerCasingLitresPerMetre: number;
  /**
   * Where the lower casing starts. L21, which the sheet sets to the
   * sentinel 1000 when the string has no crossover — deeper than any
   * hole, so the whole string counts as upper casing.
   */
  crossoverDepthM: number;
  /** Actual casing bottom (Tubing Instruction). Absent only for legacy callers. */
  casingBottomDepthM?: number | null;
};

/**
 * The annular volume of one zone, in litres.
 *
 * This is the shape of Completion_Instru!P21, P28 and P34, which are
 * three copies of the same IFS:
 *
 *   crossover <= top     -> (bottom - top) * (hole - lower)
 *   top < crossover < bottom
 *                        -> (bottom - crossover) * (hole - lower)
 *                         + (crossover - top)    * (hole - upper)
 *   crossover >= bottom  -> (bottom - top) * (hole - upper)
 *
 * In words: the part of the zone beside the lower casing is measured
 * against the lower casing and the part beside the upper casing against
 * the upper one. P15, the head cement, is the third branch written out
 * longhand.
 */
export function annulusVolumeLitres(
  topDepthM: number,
  bottomDepthM: number,
  {
    holeLitresPerMetre,
    upperCasingLitresPerMetre,
    lowerCasingLitresPerMetre,
    crossoverDepthM,
    casingBottomDepthM,
  }: AnnulusGeometry,
): number {
  if (bottomDepthM <= topDepthM) return 0;

  /*
   * The hole, less the casing standing in it. The casing term is the
   * shared one, so the theoretical annulus and the caliper-measured
   * annulus split the string at the same crossover.
   */
  const hole = (bottomDepthM - topDepthM) * holeLitresPerMetre;

  const casing = casingVolumeBetween({
    topM: topDepthM,
    bottomM: bottomDepthM,
    upperCasingLitresPerMetre,
    lowerCasingLitresPerMetre,
    crossoverDepthM,
    casingBottomDepthM,
  });

  return hole - casing;
}

/**
 * The gravel pack, which is the one zone that runs past the casing.
 *
 * Completion_Instru!P39:
 *
 *   =(L47 - L36) * (R7 - R9) + (D49 - L47) * R7
 *
 * Above the shoe it is an annulus like any other zone; below the shoe
 * there is no casing in the way, so the full bore counts. Treating the
 * whole interval as annulus would understate it by the rat hole.
 */
export function gravelVolumeLitres(
  gravelTopDepthM: number,
  tubingShoeDepthM: number,
  holeBottomDepthM: number,
  geometry: AnnulusGeometry,
): number {
  const annulus = annulusVolumeLitres(
    gravelTopDepthM,
    tubingShoeDepthM,
    geometry,
  );

  const belowShoe =
    Math.max(holeBottomDepthM - tubingShoeDepthM, 0) *
    geometry.holeLitresPerMetre;

  return annulus + belowShoe;
}

export type MaterialSpec = {
  /** 99_Reference_Tables F20:F23. */
  kgPerCubicMetre: number | null;
  /** 99_Reference_Tables D20:D23. */
  kgPerBag: number | null;
};

/**
 * Volume to weight. Completion_Instru!P16 = P15 * F21 / 1000 — the
 * litres are a thousandth of a cubic metre, so the density divides by
 * 1000 rather than multiplying.
 */
export function weightKg(
  volumeLitres: number | null,
  spec: MaterialSpec,
): number | null {
  if (volumeLitres === null || spec.kgPerCubicMetre === null) return null;

  return (volumeLitres * spec.kgPerCubicMetre) / 1000;
}

/** Weight to bags. P17 = P16 / D21. */
export function bagCount(
  weight: number | null,
  spec: MaterialSpec,
): number | null {
  if (weight === null || !spec.kgPerBag) return null;

  return weight / spec.kgPerBag;
}

/**
 * Mixing water for the cement. P31 = P29 / J23, the water-to-cement
 * ratio. Only the Cement d1.8 zone has this row on the sheet.
 */
export function mixingWaterLitres(
  cementWeightKg: number | null,
  waterCementRatio: number,
): number | null {
  if (cementWeightKg === null || !waterCementRatio) return null;

  return cementWeightKg / waterCementRatio;
}

/**
 * Realised volume over the volume the caliper measured for the same
 * interval. Final_Report!S18 = S16 / '99_Reference_Tables'!H44.
 *
 * Above 1 means more material went in than the hole should have taken,
 * which is the washout the log is there to find.
 */
export function bulkDensity(
  realisedVolumeLitres: number | null,
  caliperVolumeLitres: number | null,
): number | null {
  if (realisedVolumeLitres === null || !caliperVolumeLitres) return null;

  return realisedVolumeLitres / caliperVolumeLitres;
}

/** Weight back to a volume, for the realised column. S16 = S17*1000/F21. */
export function volumeFromWeightLitres(
  weight: number | null,
  spec: MaterialSpec,
): number | null {
  if (weight === null || !spec.kgPerCubicMetre) return null;

  return (weight * 1000) / spec.kgPerCubicMetre;
}
