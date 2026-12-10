// src/utils/intervalValidation.ts
//
// Depth-interval rules, in one place, for anything drawn against a
// borehole: lithological layers on the Drilling and Reaming sheets and
// filling materials on the Completion sheet.
//
// Each page used to do its own partial check, or none. The result was
// that a reversed interval (From 20, To 10) was silently not drawn with
// no message, and Save stayed enabled until SQL Server rejected it; an
// overlap made the log draw no layers at all rather than warn; and a
// half-filled interval saved with a blank depth (TC-DRIL-310 to 313,
// TC-REAM-310 to 313, TC-COM-307 to 312).

export type DepthInterval = {
  id: string;
  fromDepth: number | null;
  toDepth: number | null;
  /** Used in the overlap message, e.g. "Clay overlaps with Sand." */
  label?: string;
};

export type IntervalIssue = {
  id: string;
  message: string;
  /** `error` blocks Save. `warning` is shown but does not block. */
  severity: "error" | "warning";
};

type ValidateOptions = {
  /** Shallowest allowed depth. Defaults to the surface. */
  minDepth?: number;
  /** Deepest allowed depth — the final or reaming depth. */
  maxDepth?: number | null;
  /** How the limit is described in the message. */
  maxDepthLabel?: string;
  /** What the thing being measured is called in messages. */
  itemLabel?: string;
  /**
   * What the two ends are called on screen. The stored columns are
   * always shallow <= deep, because that is what the database's CHECK
   * requires, but a sheet may present them the other way round - the
   * Completion sheet asks for the bottom first, because that is the end
   * filling starts from.
   */
  shallowLabel?: string;
  deepLabel?: string;
  /**
   * Whether overlapping intervals block Save or only warn. The
   * hydrogeologist has not yet ruled on this, so it warns by default
   * and the valid intervals still draw (TC-DRIL-313).
   */
  overlapSeverity?: "error" | "warning";
};

export type IntervalValidation = {
  issues: IntervalIssue[];
  /** Issues for one interval, keyed by id, for rendering on its card. */
  issuesById: Map<string, IntervalIssue[]>;
  /** False when at least one `error` is present. */
  canSave: boolean;
  /** True when nothing at all is wrong. */
  isClean: boolean;
};

function describe(interval: DepthInterval, fallback: string): string {
  return interval.label?.trim() || fallback;
}

export function validateIntervals(
  intervals: DepthInterval[],
  {
    minDepth = 0,
    maxDepth = null,
    maxDepthLabel = "final drilled depth",
    itemLabel = "layer",
    shallowLabel = "From depth",
    deepLabel = "To depth",
    overlapSeverity = "warning",
  }: ValidateOptions = {},
): IntervalValidation {
  const issues: IntervalIssue[] = [];

  const add = (
    id: string,
    message: string,
    severity: IntervalIssue["severity"] = "error",
  ) => issues.push({ id, message, severity });

  for (const interval of intervals) {
    const { id, fromDepth, toDepth } = interval;

    const hasFrom = fromDepth !== null;
    const hasTo = toDepth !== null;

    // One depth filled and the other not. This used to save with a
    // blank depth (TC-DRIL-312, TC-REAM-312, TC-COM-312).
    if (!hasFrom && !hasTo) {
      add(
        id,
        `Enter the ${shallowLabel} and the ${deepLabel} for this ${itemLabel}.`,
      );
      continue;
    }

    if (!hasFrom || !hasTo) {
      add(
        id,
        hasFrom
          ? `Enter the ${deepLabel} as well, or clear the ${shallowLabel}.`
          : `Enter the ${shallowLabel} as well, or clear the ${deepLabel}.`,
      );
      continue;
    }

    if (fromDepth < minDepth || toDepth < minDepth) {
      add(id, `Depths cannot be above ${minDepth} m.`);
      continue;
    }

    // Reversed and zero-thickness intervals. The database rejects
    // From > To but allows From = To, so a zero-thickness interval
    // saved happily and then drew nothing (TC-DRIL-310, TC-DRIL-311).
    if (fromDepth > toDepth) {
      add(id, `The ${shallowLabel} must be shallower than the ${deepLabel}.`);
      continue;
    }

    if (fromDepth === toDepth) {
      add(id, `A ${itemLabel} must cover a depth range, not a single point.`);
      continue;
    }

    // The limit is only checked when there is one. A blank or zero
    // final depth means nothing is enforced, which is worth saying
    // rather than silently skipping (TC-DRIL-508, TC-REAM-508).
    if (maxDepth !== null && maxDepth > 0 && toDepth > maxDepth) {
      add(id, `Exceeds the ${maxDepthLabel} of ${maxDepth} m.`);
    }
  }

  // Overlaps, checked between neighbours once sorted by top depth.
  const usable = intervals
    .filter(
      (interval): interval is DepthInterval & { fromDepth: number; toDepth: number } =>
        interval.fromDepth !== null &&
        interval.toDepth !== null &&
        interval.fromDepth < interval.toDepth,
    )
    .sort((first, second) => first.fromDepth - second.fromDepth);

  for (let index = 0; index < usable.length - 1; index += 1) {
    const current = usable[index];
    const next = usable[index + 1];

    if (current.toDepth > next.fromDepth) {
      const currentName = describe(current, `the ${itemLabel} above`);
      const nextName = describe(next, `the ${itemLabel} below`);

      add(
        current.id,
        `Overlaps ${nextName} between ${next.fromDepth} and ${current.toDepth} m.`,
        overlapSeverity,
      );

      add(
        next.id,
        `Overlaps ${currentName} between ${next.fromDepth} and ${current.toDepth} m.`,
        overlapSeverity,
      );
    }
  }

  const issuesById = new Map<string, IntervalIssue[]>();

  for (const issue of issues) {
    const existing = issuesById.get(issue.id);

    if (existing) {
      existing.push(issue);
    } else {
      issuesById.set(issue.id, [issue]);
    }
  }

  return {
    issues,
    issuesById,
    canSave: !issues.some((issue) => issue.severity === "error"),
    isClean: issues.length === 0,
  };
}

/**
 * Whether an interval is complete enough to draw. The diagrams need
 * this separately from validation: an overlap should still let the
 * valid intervals render rather than blanking the whole log, which is
 * what used to happen (TC-DRIL-313).
 */
export function isDrawable(interval: DepthInterval): boolean {
  return (
    interval.fromDepth !== null &&
    interval.toDepth !== null &&
    interval.fromDepth < interval.toDepth
  );
}

/**
 * A depth-to-pixel scale that refuses to collapse. Every diagram did
 * `depth / finalDepth`, so a blank or zero final depth divided by zero
 * and mapped every layer to the top of the sheet, piling them up
 * (TC-DRIL-212, TC-REAM-212).
 *
 * Returning null when there is no usable depth lets the caller draw an
 * empty sheet and say why, instead of drawing a wrong one.
 */
export function createSafeDepthScale(
  maxDepth: number | null | undefined,
  topY: number,
  height: number,
): ((depth: number) => number) | null {
  if (maxDepth === null || maxDepth === undefined) return null;
  if (!Number.isFinite(maxDepth) || maxDepth <= 0) return null;

  return (depth: number) => topY + (depth / maxDepth) * height;
}
