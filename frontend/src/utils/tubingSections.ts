// src/utils/tubingSections.ts
//
// The string broken into the four sections a hydrogeologist orders
// and checks against: screens, bottom tubing, and the upper tubing
// either side of the top reducer.
//
// The reducer is what makes the upper string two things rather than
// one. Above it the pipe is the wider upper-casing diameter; below it
// the narrower lower-casing diameter runs down to the screens. A
// producer steps that way and so carries a crossover; an injector is
// one diameter throughout and carries none - casingPurpose.ts says
// which. So on an injector there is no top reducer, nothing above it,
// and the whole upper string is one section.
//
// Intervals are stacked from the bottom: sequence 1 is the deepest.
// Everything here therefore walks the list in sequence order and
// treats "above" as later in the sequence.
//
// Kept free of React so it can be unit tested directly.

import { resolveTubeShape } from "#features/well-diagram/utils/casingEquipment.ts";
import { expectedReducer } from "#shared/utils/casingPurpose.ts";

import type { CasingEquipment } from "#shared/types/common.types.ts";
import type { TubingInterval } from "../types/tubingInstruction.types";

export type TubingSectionTotals = {
  /** Every screened joint, wherever it sits. */
  screensM: number;

  /** Plain pipe below the top reducer's lowest point, bar the screens. */
  bottomTubingM: number;

  /**
   * Upper tubing below the top reducer.
   *
   * On a string with no reducer this holds the whole upper run and
   * `upperAboveReducerM` is 0 - there is no reducer to be above.
   */
  upperBelowReducerM: number;

  /** Upper tubing above the top reducer. */
  upperAboveReducerM: number;

  /**
   * The reducers themselves.
   *
   * Kept apart from the two upper sections rather than added to
   * either: a reducer sits astride the boundary between them, so
   * putting it on one side would make that section longer than the
   * pipe actually run there. On its own line the four sections plus
   * this come to the string's full length, with nothing unexplained.
   */
  reducerM: number;

  /** Depth to the top of the topmost reducer, or null where there is none. */
  topReducerDepthM: number | null;

  /** The string's own length, every interval summed. */
  totalStringM: number;
};

/** Whether an interval is a crossover, i.e. a reducer. */
export function isReducer(
  interval: TubingInterval,
  casingEquipments: CasingEquipment[],
): boolean {
  return (
    resolveTubeShape(casingEquipments, interval.tubeTypeId) === "wideCasing"
  );
}

/**
 * The intervals in running order, shallowest last.
 *
 * Copied before sorting: these arrays are held in component state and
 * sorting in place would reorder the table as a side effect.
 */
function inSequence(intervals: readonly TubingInterval[]): TubingInterval[] {
  return [...intervals].sort((first, second) => first.sequence - second.sequence);
}

/**
 * Index of the topmost reducer, or -1.
 *
 * Topmost, not the only one: a string may carry more than one
 * crossover, and the one that divides the upper string is the
 * shallowest. Sequence order makes that the last match.
 */
function topReducerIndex(
  ordered: readonly TubingInterval[],
  casingEquipments: CasingEquipment[],
): number {
  for (let index = ordered.length - 1; index >= 0; index -= 1) {
    if (isReducer(ordered[index], casingEquipments)) return index;
  }

  return -1;
}

/**
 * Depth from surface to the top of each interval, by sequence index.
 *
 * Measured down from the string's top rather than up from its bottom,
 * because that is how a depth is read on site: the deepest interval
 * ends at the string's full length and the shallowest starts at 0.
 *
 * This ignores `tubingBottomDepth` entirely. That value is where the
 * string's bottom sits in the hole, which differs from the string's
 * own length by whatever stands above ground - mixing the two is how
 * a depth ends up out by a metre or two.
 */
export function topDepths(intervals: readonly TubingInterval[]): number[] {
  const ordered = inSequence(intervals);
  const total = ordered.reduce((sum, row) => sum + row.length, 0);

  const depths: number[] = new Array(ordered.length).fill(0);
  let fromBottom = 0;

  for (let index = 0; index < ordered.length; index += 1) {
    fromBottom += ordered[index].length;
    depths[index] = total - fromBottom;
  }

  return depths;
}

/**
 * Totals for each section of the string.
 *
 * The reducers total on a line of their own, so the sections plus the
 * reducers come to the string's full length. Caps count. A bottom cap is run as part of the bottom string and a
 * head cap as part of the top, so each falls to whichever section it
 * physically sits in - its position in the sequence decides, exactly
 * as it does for a length of pipe.
 *
 * A centraliser does not count: it is a clamp fitted around pipe that
 * is already counted, so adding it would count the same metre twice.
 *
 * Anything unrecognised is left out too - an interval whose equipment
 * row has gone is a data problem, and quietly adding its length to a
 * section would hide it.
 */
export function tubingSectionTotals(
  intervals: readonly TubingInterval[],
  casingEquipments: CasingEquipment[],
): TubingSectionTotals {
  const ordered = inSequence(intervals);
  const depths = topDepths(ordered);
  const reducerAt = topReducerIndex(ordered, casingEquipments);

  let screensM = 0;
  let bottomTubingM = 0;
  let upperBelowReducerM = 0;
  let upperAboveReducerM = 0;
  let reducerM = 0;

  /*
   * The deepest screen divides bottom tubing from upper. Found once
   * rather than per row, and found by sequence because "deepest" is
   * the lowest sequence, not the smallest depth.
   */
  const deepestScreen = ordered.findIndex(
    (candidate) =>
      resolveTubeShape(casingEquipments, candidate.tubeTypeId) === "screen",
  );

  ordered.forEach((row, index) => {
    const shape = resolveTubeShape(casingEquipments, row.tubeTypeId);

    if (shape === "screen") {
      screensM += row.length;
      return;
    }

    // Reducers total on their own line.
    if (shape === "wideCasing") {
      reducerM += row.length;
      return;
    }

    /*
     * Caps are run with the string and are counted; a centraliser is
     * a clamp around pipe that is already counted, so it is not.
     */
    const counts =
      shape === "casing" || shape === "bottomCap" || shape === "headCap";

    if (!counts) return;

    /*
     * Below the deepest screen is bottom tubing, whether or not the
     * string has a reducer - an injector has no crossover but still
     * has pipe and a cap beneath its screens.
     */
    if (deepestScreen !== -1 && index < deepestScreen) {
      bottomTubingM += row.length;
      return;
    }

    /*
     * Above the top reducer, where there is one. With no reducer
     * every remaining joint is upper tubing of one diameter, which
     * the "below" section holds - there is nothing to be above.
     */
    if (reducerAt !== -1 && index > reducerAt) {
      upperAboveReducerM += row.length;
      return;
    }

    upperBelowReducerM += row.length;
  });

  const round = (value: number) => Number(value.toFixed(2));

  return {
    screensM: round(screensM),
    bottomTubingM: round(bottomTubingM),
    upperBelowReducerM: round(upperBelowReducerM),
    upperAboveReducerM: round(upperAboveReducerM),
    reducerM: round(reducerM),
    topReducerDepthM: reducerAt === -1 ? null : round(depths[reducerAt]),
    totalStringM: round(ordered.reduce((sum, row) => sum + row.length, 0)),
  };
}

/**
 * The deepest point the string reaches, in metres below surface.
 *
 * The recorded bottom depth when there is one, because that is a
 * measurement; otherwise the string's own length, which assumes
 * nothing stands above ground. Null when there is neither, rather
 * than 0 - a string of no length and a string nobody measured are
 * different things.
 */
export function maxTubingDepth(
  intervals: readonly TubingInterval[],
  tubingBottomDepth: number | null | undefined,
): number | null {
  if (
    tubingBottomDepth !== null &&
    tubingBottomDepth !== undefined &&
    tubingBottomDepth > 0
  ) {
    return Number(tubingBottomDepth.toFixed(2));
  }

  const total = intervals.reduce((sum, row) => sum + row.length, 0);

  return total > 0 ? Number(total.toFixed(2)) : null;
}

/**
 * Whether the top reducer's depth is worth showing for this hole.
 *
 * A producer steps from a wider upper casing to a narrower lower one
 * and so carries a crossover; that depth is where the well divides
 * into its upper and lower sections, and it is what somebody plans
 * around. An injector is one diameter throughout and has no such
 * division, so the figure would be meaningless there - and a reducer
 * row on an injector is a mistake in the record rather than a depth
 * worth reporting.
 *
 * Where the hole's purpose was never recorded the string itself
 * decides: a reducer that is physically there is shown. Hiding a real
 * measurement because a free-text field is blank helps nobody.
 */
export function showsTopReducerDepth(
  subPurpose: string | null | undefined,
  hasReducer: boolean,
): boolean {
  const expected = expectedReducer(subPurpose);

  if (expected === true) return true;
  if (expected === false) return false;

  return hasReducer;
}
