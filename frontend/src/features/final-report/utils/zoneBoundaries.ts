// src/utils/zoneBoundaries.ts
//
// Where each filling zone starts and stops.
//
// Logged first, instructed second: the input report holds what the
// completion run actually found, the completion instruction what was
// planned, and the tubing instruction what the screen was specified at.
// The Summary and the Final Report both read this, so the two pages
// measure the same zones and cannot report different thicknesses for
// one well.
//
// Kept free of imports beyond types so it can be unit tested directly.

export type ZoneBoundaryMaterial = {
  materialType: string;
  fromDepth: number | null;
  toDepth: number | null;
};

export type ZoneBoundarySources = {
  cementPlugTopM?: number | null;
  clayPlugTopM?: number | null;
  gravelTopM?: number | null;
  topScreenRealisedM?: number | null;
  bottomScreenRealisedM?: number | null;
};

export type ZoneBoundaries = {
  cementPlugTop: number | null;
  clayTop: number | null;
  gravelTop: number | null;
  screenTop: number | null;
  screenBottom: number | null;
};

/**
 * The shallowest depth a material of exactly this type reaches.
 *
 * Matching on the stored type rather than on the material's name is
 * what keeps the cement plug and the gel cement apart. A substring
 * search for "cement" matches "Gel cement d1.5" as readily as
 * "Cement d1.8", so the cement plug's top was being pulled up to the
 * gel cement's top: the gel zone collapsed to nothing and the cement
 * plug swallowed it. materialType is a closed set - gravel, clay,
 * cement, gelCement, sand - so an exact match is both safe and precise.
 */
export function plannedTop(
  materials: readonly ZoneBoundaryMaterial[],
  materialType: string,
): number | null {
  const tops = materials
    .filter((material) => material.materialType === materialType)
    .map((material) =>
      Math.min(material.fromDepth ?? Infinity, material.toDepth ?? Infinity),
    )
    .filter((depth) => Number.isFinite(depth));

  return tops.length > 0 ? Math.min(...tops) : null;
}

/** Each zone boundary, logged where it is known and instructed otherwise. */
export function deriveZoneBoundaries({
  report,
  materials = [],
  screenTopDepth = null,
  screenBottomDepth = null,
}: {
  report: ZoneBoundarySources | null;
  materials?: readonly ZoneBoundaryMaterial[];
  /** From the tubing instruction, where the screen was specified. */
  screenTopDepth?: number | null;
  screenBottomDepth?: number | null;
}): ZoneBoundaries {
  return {
    cementPlugTop: report?.cementPlugTopM ?? plannedTop(materials, "cement"),
    clayTop: report?.clayPlugTopM ?? plannedTop(materials, "clay"),
    gravelTop: report?.gravelTopM ?? plannedTop(materials, "gravel"),

    /*
     * The screen falls back to the tubing instruction, which is where
     * it was specified before anyone measured it. Without that, the
     * gravel pack - the one zone whose foot is the screen - had no
     * bottom until the completion run was logged, so its theoretical
     * weight stayed blank on every well still being drilled.
     */
    screenTop: report?.topScreenRealisedM ?? screenTopDepth,
    screenBottom: report?.bottomScreenRealisedM ?? screenBottomDepth,
  };
}
