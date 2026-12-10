/**
 * Final-depth filtering for the Summary's full set of holes.
 *
 * The depth is already present on every Drillhole returned by acQuire's
 * collar view, so this filter runs before paging and avoids loading six
 * instruction sheets merely to decide whether a hole is in range.
 *
 * Null is "never recorded", not zero; zero is a valid reading.
 */
export type DepthBounds =
  | { valid: true; minimumM: number | null; maximumM: number | null }
  | { valid: false; reason: "minimum" | "maximum" | "range" };

function optionalNonnegativeNumber(value: string): number | null | undefined {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function parseDepthBounds(minimum: string, maximum: string): DepthBounds {
  const minimumM = optionalNonnegativeNumber(minimum);
  const maximumM = optionalNonnegativeNumber(maximum);

  if (minimumM === undefined) return { valid: false, reason: "minimum" };
  if (maximumM === undefined) return { valid: false, reason: "maximum" };
  if (minimumM !== null && maximumM !== null && minimumM > maximumM) {
    return { valid: false, reason: "range" };
  }

  return { valid: true, minimumM, maximumM };
}

/** Apply the bounds to *all* candidate holes, before pageOf cuts a page. */
export function filterByDepthBounds<T extends {
  hole: { maxDepth?: number | null };
}>(options: readonly T[], bounds: DepthBounds): T[] {
  // An invalid input must not silently remove a campaign's holes.
  if (!bounds.valid) return [...options];
  const { minimumM, maximumM } = bounds;
  if (minimumM === null && maximumM === null) return [...options];

  return options.filter(({ hole }) => {
    const depth = hole.maxDepth;
    if (typeof depth !== "number" || !Number.isFinite(depth) || depth < 0) {
      return false;
    }
    if (minimumM !== null && depth < minimumM) return false;
    if (maximumM !== null && depth > maximumM) return false;
    return true;
  });
}
