// Pure layout maths for the completion diagram: which filling zones are
// drawable, and where their depth badges and thickness numbers are placed
// so neighbouring labels never print on top of one another.

import type { FillingMaterial } from "../types.ts";

export type PlacedFillingMaterial = FillingMaterial & {
  fromDepth: number;
  toDepth: number;
};

/*
 * The borehole wall is drawn this much past the foot of the depth
 * scale, so the hole's bottom line sits clear of the deepest zone's
 * boundary badge.
 *
 * The filling zones are scaled to the foot, so without allowing for
 * this the deepest zone stopped ten pixels short of the wall and
 * left a bare strip of borehole pattern beneath it - about 2.6 m at
 * a 167 m scale, which read as the gravel failing to reach the
 * bottom of the hole however deep it was entered.
 */
export const BOREHOLE_FOOT_OVERHANG = 10;

export const DEPTH_BADGE_HEIGHT = 18;
const DEPTH_BADGE_GAP = 3;

/** The zones with both depths entered, top-down, and the deepest point any reaches. */
export function completionFillZones(fillingMaterials: FillingMaterial[]) {
  const validFillingMaterials = fillingMaterials.filter(
    (
      material,
    ): material is FillingMaterial & {
      fromDepth: number;
      toDepth: number;
    } => material.fromDepth !== null && material.toDepth !== null,
  );

  const sortedMaterials = [...validFillingMaterials].sort((a, b) => {
    const aTop = Math.min(a.fromDepth, a.toDepth);
    const bTop = Math.min(b.fromDepth, b.toDepth);
    return aTop - bTop;
  });

  /* The deepest point any zone reaches, for the rule above. */
  const deepestZoneBottomDepth = validFillingMaterials.reduce(
    (deepest, material) =>
      Math.max(deepest, material.fromDepth, material.toDepth),
    0,
  );

  return { sortedMaterials, deepestZoneBottomDepth };
}

/*
 * Depth badges belong to the material immediately below a boundary.
 * Keep their original depth values but spread out their displayed Y
 * positions when neighbouring boundaries would otherwise overlap.
 * Leader lines keep each displaced badge tied to the real boundary.
 */
export function depthBadgeLayout({
  sortedMaterials,
  deepestZoneBottomDepth,
  localDepthToY,
  boreholeY,
  boreholeBottomY,
}: {
  sortedMaterials: PlacedFillingMaterial[];
  deepestZoneBottomDepth: number;
  localDepthToY: (depth: number) => number;
  boreholeY: number;
  boreholeBottomY: number;
}): Map<string, number> {
  const DEPTH_BADGE_MIN_Y = boreholeY + 2;
  const DEPTH_BADGE_MAX_Y = boreholeBottomY - DEPTH_BADGE_HEIGHT - 2;
  const depthBadgeY = new Map<string, number>();
  const depthBadges = sortedMaterials
    .map((material) => ({
      id: material.id,
      bottomDepth: Math.max(material.fromDepth, material.toDepth),
    }))
    // The last material reaches the borehole foot. Its bottom depth is already
    // labelled on the ground/bottom line; do not repeat it as a colour badge.
    .filter((item) => item.bottomDepth < deepestZoneBottomDepth - 0.00001)
    .sort((a, b) => a.bottomDepth - b.bottomDepth);

  const badgeTopPositions: number[] = [];
  for (const badge of depthBadges) {
    const idealTop = localDepthToY(badge.bottomDepth) - DEPTH_BADGE_HEIGHT / 2;
    const previousTop = badgeTopPositions[badgeTopPositions.length - 1];
    badgeTopPositions.push(
      Math.max(
        idealTop,
        previousTop === undefined
          ? DEPTH_BADGE_MIN_Y
          : previousTop + DEPTH_BADGE_HEIGHT + DEPTH_BADGE_GAP,
      ),
    );
  }
  // If the lowest label was pushed below the borehole, pack upwards.
  for (let i = badgeTopPositions.length - 1; i >= 0; i -= 1) {
    const nextTop = badgeTopPositions[i + 1];
    const maximumTop =
      nextTop === undefined
        ? DEPTH_BADGE_MAX_Y
        : nextTop - DEPTH_BADGE_HEIGHT - DEPTH_BADGE_GAP;
    badgeTopPositions[i] = Math.min(badgeTopPositions[i], maximumTop);
  }
  depthBadges.forEach((badge, index) => {
    depthBadgeY.set(
      badge.id,
      Math.max(DEPTH_BADGE_MIN_Y, badgeTopPositions[index]),
    );
  });

  return depthBadgeY;
}

// Material names must stay at the vertical centre of their actual bands.
// The previous collision-avoidance pass moved short-zone names downward,
// notably Wetronit. Each name is one line, with a smaller font in thin bands.

// Thickness dimensions must be shown for *every* material, even a thin
// Cement/Wetronit interval. Pack the NUMBERS (not the arrow endpoints)
// vertically so close intervals don't print text on top of one another.
export function thicknessLabelLayout({
  sortedMaterials,
  localDepthToY,
  boreholeY,
  boreholeBottomY,
}: {
  sortedMaterials: PlacedFillingMaterial[];
  localDepthToY: (depth: number) => number;
  boreholeY: number;
  boreholeBottomY: number;
}): Map<string, number> {
  const thicknessLabelY = new Map<string, number>();
  const THICKNESS_LABEL_SPACING = 14;
  const thicknessItems = sortedMaterials.map((material) => ({
    id: material.id,
    idealY:
      (localDepthToY(Math.min(material.fromDepth, material.toDepth)) +
        localDepthToY(Math.max(material.fromDepth, material.toDepth))) /
        2 +
      3,
  }));
  const thicknessPositions: number[] = [];
  for (const item of thicknessItems) {
    const previous = thicknessPositions[thicknessPositions.length - 1];
    thicknessPositions.push(
      Math.max(
        item.idealY,
        previous === undefined
          ? boreholeY + 10
          : previous + THICKNESS_LABEL_SPACING,
      ),
    );
  }
  for (let i = thicknessPositions.length - 1; i >= 0; i -= 1) {
    const next = thicknessPositions[i + 1];
    thicknessPositions[i] = Math.min(
      thicknessPositions[i],
      next === undefined ? boreholeBottomY + 6 : next - THICKNESS_LABEL_SPACING,
    );
  }
  thicknessItems.forEach((item, index) => {
    thicknessLabelY.set(
      item.id,
      Math.max(boreholeY + 10, thicknessPositions[index]),
    );
  });

  return thicknessLabelY;
}
