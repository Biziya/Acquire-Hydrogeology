// src/utils/casingString.ts
//
// The geometry of a tubing string drawn against a borehole.
//
// The Tubing and Completion sheets both draw the same physical string,
// but each had its own copy of this arithmetic and the two had drifted:
//
//   * Tubing scaled every segment's width from its diameter; Completion
//     used a fixed width per shape, so the same string was a uniform
//     column on one sheet and a stepped one on the other.
//   * Tubing drew the bow-spring centralizer clips; Completion did not,
//     so a centralised interval looked like plain casing there.
//   * A head cap was 4px wider than the pipe on Tubing and flush with
//     it on Completion.
//   * The screen "End" callout read the wrong segment end on Completion
//     - the top of the joint ABOVE the screen rather than the top of the
//     screen - so the two sheets printed different screen intervals for
//     one string.
//
// Kept free of React imports so it can be unit tested directly.

import { resolveTubeShape, type TubeShape } from "./casingEquipment.ts";

import type { CasingEquipment } from "#shared/types/common.types.ts";
import type { TubingInterval } from "../../../types/tubingInstruction.types";

/** One drawn segment of the string, in SVG user units. */
export type CasingSegment = {
  row: TubingInterval;
  shape: TubeShape;

  /** Top edge of the rect. */
  y: number;
  height: number;

  /** Depth in metres at the top and bottom edges. Deeper = larger. */
  topMeter: number;
  bottomMeter: number;
};

/**
 * Nothing shorter than this is drawn, so a 0.15 m bottom cap on a 160 m
 * string is still visible rather than collapsing to a hairline.
 */
const MIN_SEGMENT_HEIGHT = 4;

/** Narrowest a scaled pipe may get before it stops reading as a pipe. */
export const MIN_TUBE_WIDTH = 6;

/**
 * How much wider than the nominal pipe each shape sits when it has no
 * diameter of its own. A crossover and a centraliser stand proud of the
 * string; a cap only slightly; screen and casing are flush.
 */
const SHAPE_WIDTH_BONUS: Record<TubeShape, number> = {
  casing: 0,
  wideCasing: 8,
  screen: 0,
  centraliser: 8,
  headCap: 4,
  bottomCap: 0,
  unknown: 0,
};

/**
 * Stacks the intervals from the bottom of the hole upwards.
 *
 * Sequence 1 sits at the bottom, which is the order the string is run
 * in, so the list is sorted by sequence and walked from the borehole's
 * bottom edge towards the surface.
 */
export function buildCasingSegments({
  intervals,
  casingEquipments,
  tubingBottomDepth,
  boreholeBottomY,
  boreholeHeight,
}: {
  intervals: TubingInterval[];
  casingEquipments: CasingEquipment[];
  tubingBottomDepth: number;
  boreholeBottomY: number;
  boreholeHeight: number;

  /**
   * The sheet's own depth-to-pixel scale, where it has one.
   *
   * Without it the string is drawn on its own scale, with its shoe
   * pinned to `boreholeBottomY` - the foot of the drawing. That is
   * right on the Tubing sheet, where the string IS the drawing and
   * nothing is shown below it.
   *
   * It is wrong on the Completion sheet, where the foot of the
   * drawing is the bottom of the HOLE. The casing hangs above that:
   * a string run to 166.5 m in a 167 m hole leaves half a metre of
   * sump, and the gravel fills it. Pinning the shoe to the foot drew
   * the casing half a metre too long and buried the gravel beneath
   * it - the hole bottom and the shoe landed on the same pixel.
   *
   * Passing a scale puts the shoe at depthToY(tubingBottomDepth) and
   * leaves the sump open.
   */
}): CasingSegment[] {
  const bottomToTop = [...intervals].sort(
    (first, second) => first.sequence - second.sequence,
  );

  let currentBottomY = boreholeBottomY;
  let cumulativeLength = 0;

  return bottomToTop.map((row) => {
    const bottomMeter = tubingBottomDepth - cumulativeLength;
    const topMeter = bottomMeter - row.length;

    const height =
      tubingBottomDepth > 0
        ? Math.max(
            (row.length / tubingBottomDepth) * boreholeHeight,
            MIN_SEGMENT_HEIGHT,
          )
        : MIN_SEGMENT_HEIGHT;

    const y = currentBottomY - height;

    cumulativeLength += row.length;
    currentBottomY = y;

    return {
      row,
      shape: resolveTubeShape(casingEquipments, row.tubeTypeId),
      y,
      height,
      topMeter,
      bottomMeter,
    };
  });
}

/**
 * The diameter the fixed `tubingWidth` stands for.
 *
 * Taken from the widest interval rather than a constant, so a string of
 * uniformly non-standard pipe still fills the drawing sensibly. Falls
 * back to 100 when no interval carries a diameter at all.
 */
export function referenceDiameterOf(intervals: TubingInterval[]): number {
  return (
    intervals.reduce(
      (widest, interval) => Math.max(widest, Number(interval.diameter) || 0),
      0,
    ) || 100
  );
}

/**
 * How wide to draw one segment.
 *
 * A diameter, where there is one, decides the width: a 50 mm interval in
 * a 100 mm string renders at half width. Where there is none the shape's
 * own nominal width stands in, which is what keeps a crossover or a
 * centraliser standing proud of an otherwise undimensioned string.
 */
export function tubeWidthFor({
  shape,
  diameter,
  referenceDiameter,
  tubingWidth,
}: {
  shape: TubeShape;
  diameter: number | null | undefined;
  referenceDiameter: number;
  tubingWidth: number;
}): number {
  const value = Number(diameter) || 0;

  if (value <= 0) {
    return tubingWidth + SHAPE_WIDTH_BONUS[shape];
  }

  return Math.max(
    (value / referenceDiameter) * tubingWidth,
    MIN_TUBE_WIDTH,
  );
}

/** Where a screen's Start and End callouts belong. */
export type ScreenCallout = {
  kind: "start" | "end";
  /** Y of the leader line. */
  y: number;
  /** Depth the callout reports, in metres. */
  value: number;
};

/**
 * Finds the two ends of the screened section.
 *
 * Start is the foot of the first screen joint. End is the head of the
 * last one, which is read off the BOTTOM edge of the first non-screen
 * joint above it - the two share an edge, so that bottom is the top of
 * the screen.
 *
 * Reading the non-screen joint's own top instead put End one joint
 * length too shallow, which is what the Completion sheet was doing.
 */
export function screenCallouts(segments: CasingSegment[]): ScreenCallout[] {
  const callouts: ScreenCallout[] = [];

  segments.forEach((segment, index) => {
    const isScreen = segment.shape === "screen";
    const previousWasScreen = segments[index - 1]?.shape === "screen";

    if (isScreen && !previousWasScreen) {
      callouts.push({
        kind: "start",
        y: segment.y + segment.height,
        value: segment.bottomMeter,
      });
    }

    if (!isScreen && previousWasScreen) {
      callouts.push({
        kind: "end",
        y: segment.y + segment.height,
        value: segment.bottomMeter,
      });
    }
  });

  return callouts;
}
