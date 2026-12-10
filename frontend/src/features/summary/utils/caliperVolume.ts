// The caliper log's cumulative volumes, as the Summary row reads them.

import type { CaliperLogModel } from "#features/caliper/types.ts";

import { blankIfZero } from "./summaryValues.ts";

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
  return volumeAtSurface(caliperReadingsWithVolume(caliper));
}

/** The measured volume from readings already worked out. */
export function volumeAtSurface(
  readings: { depth: number; cumulativeVolume: number | null }[],
): number | null {
  if (readings.length === 0) return null;

  return blankIfZero(readings[0].cumulativeVolume ?? 0);
}
