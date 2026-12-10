// src/utils/completionFillExtent.ts
//
// How far down the Completion Instruction diagram the fill reaches.
//
// The diagram's depth scale was built from the tubing bottom and the
// filling zones' own depths. Neither knows where the HOLE ends, so
// when the deepest zone stopped at the tubing shoe the drawing
// stopped there too, and the sump below the shoe - 5.88 m on the file
// we looked at - was neither drawn nor filled.
//
// The gravel pack does run to the bottom of the hole: the Summary has
// always worked it out that way, taking the reaming depth first and
// the hole's own depth behind it. So the two sheets disagreed, with
// the Summary right.
//
// The extension here is for DRAWING ONLY. The stored fromDepth and
// toDepth are left exactly as entered - what somebody typed on the
// card is what the database keeps, and a diagram that silently
// rewrote it would be worse than one that drew it short.
//
// Kept free of imports so it can be unit tested directly.

export type FillZone = {
  fromDepth: number;
  toDepth: number;
};

/**
 * Where the hole ends, in metres.
 *
 * Reaming depth first - a reamed hole is deeper than the drilled one -
 * and the hole's own depth from acQuire's collar view behind it. Null when
 * neither is recorded, which the callers read as "draw what the
 * zones say and no more".
 *
 * `??` throughout: a depth of 0 is a reading, not a blank.
 */
export function holeBottomDepth(
  reamingDepth: number | null | undefined,
  maxDepth: number | null | undefined,
): number | null {
  return reamingDepth ?? maxDepth ?? null;
}

/** The deepest point any zone reaches, or 0 where there are none. */
export function deepestZoneBottom(zones: readonly FillZone[]): number {
  return zones.reduce(
    (deepest, zone) => Math.max(deepest, zone.fromDepth, zone.toDepth),
    0,
  );
}

/**
 * The zones as the diagram should draw them.
 *
 * The single deepest zone is stretched down to the hole bottom; the
 * rest are untouched. Only the deepest, because the zones are stacked
 * and moving any other one would overlap its neighbour.
 *
 * Nothing happens when the hole bottom is unknown, or is not below
 * the zones already - a zone is never shortened here, because a zone
 * recorded deeper than the hole is a data problem worth seeing rather
 * than one to hide by trimming the picture.
 */
export function zonesForDrawing<T extends FillZone>(
  zones: readonly T[],
  holeBottom: number | null,
): T[] {
  if (holeBottom === null || zones.length === 0) return [...zones];

  const deepest = deepestZoneBottom(zones);

  if (holeBottom <= deepest) return [...zones];

  /*
   * Found by value rather than by position: the list arrives in
   * whatever order the card holds, and the zone that touches the
   * bottom is the one to stretch.
   */
  let extended = false;

  return zones.map((zone) => {
    const bottom = Math.max(zone.fromDepth, zone.toDepth);

    if (extended || bottom !== deepest) return zone;

    extended = true;

    // The deeper of the pair is the bottom, whichever field holds it.
    return zone.fromDepth >= zone.toDepth
      ? { ...zone, fromDepth: holeBottom }
      : { ...zone, toDepth: holeBottom };
  });
}

/**
 * The deepest point the scale must reach.
 *
 * The hole bottom is included so the borehole is drawn to its real
 * end even where nothing is recorded as filling it - otherwise the
 * bottom of the drawing silently means something different from one
 * hole to the next.
 */
export function diagramMaxDepth(
  tubingBottomDepth: number | null | undefined,
  zones: readonly FillZone[],
  holeBottom: number | null,
): number {
  return Math.max(
    Number(tubingBottomDepth) || 0,
    deepestZoneBottom(zones),
    holeBottom ?? 0,
    1,
  );
}
