// src/utils/tubingDiameters.ts
//
// Which diameter each joint of the string carries.
//
// A producer steps: the upper casing is one nominal size and the
// lower casing a narrower one, with the reducer between them. Those
// two sizes are already recorded on General Info as
// nominalDiameterUpperCasing and nominalDiameterLowerCasing, so the
// tubing sheet has no business asking for them a third time - it
// fills them in and lets them be changed.
//
// What this replaces: the editor set a joint's diameter to a literal
// 150 for a crossover and 100 for anything else, every time the tube
// type changed. Two problems with that. It threw away whatever had
// been typed, and 150 was usually wider than the rest of the string,
// which mattered because the diagram draws each joint as
// diameter/widest - so putting one 150 in a string of 100s redrew
// EVERY other joint at two thirds of its width. Nothing in the data
// had changed; the picture had simply rescaled around a number
// nobody chose.
//
// Intervals stack from the bottom: sequence 1 is the deepest, so
// "above the reducer" means later in the sequence.
//
// Kept free of React so it can be unit tested directly.

import { resolveTubeShape } from "#features/well-diagram/utils/casingEquipment.ts";

import type { CasingEquipment } from "#shared/types/common.types.ts";
import type { TubingInterval } from "../types/tubingInstruction.types";

/** The two nominal sizes a hole's casing string steps between. */
export type CasingDiameters = {
  upper: number | null | undefined;
  lower: number | null | undefined;
};

/**
 * Index of the topmost crossover in a sequence-ordered list, or -1.
 *
 * Topmost because a string may carry more than one, and the one that
 * divides upper from lower is the shallowest.
 */
export function topReducerIndexOf(
  ordered: readonly TubingInterval[],
  casingEquipments: CasingEquipment[],
): number {
  for (let index = ordered.length - 1; index >= 0; index -= 1) {
    const shape = resolveTubeShape(
      casingEquipments,
      ordered[index].tubeTypeId,
    );

    if (shape === "wideCasing") return index;
  }

  return -1;
}

/**
 * The diameter one joint should carry.
 *
 * The reducer itself takes the upper size. It is the joint the string
 * steps down FROM, and giving it the wider of the two keeps it the
 * widest thing on the sheet - which is what makes it read as a step
 * rather than making everything else look thin.
 *
 * Null when the sheet has nothing to offer, which the caller reads as
 * "leave what is there". Returning 0 or a stand-in number would put
 * a measurement on the sheet that nobody recorded.
 */
export function diameterForIndex(
  index: number,
  reducerIndex: number,
  { upper, lower }: CasingDiameters,
): number | null {
  const above = reducerIndex === -1 || index >= reducerIndex;

  const chosen = above ? upper : lower;

  return typeof chosen === "number" && chosen > 0 ? chosen : null;
}

/**
 * Fills in every joint's diameter from the hole's two casing sizes.
 *
 * Returns a new array in the caller's original order; only the
 * diameter changes. A joint the sheet has no size for keeps the
 * diameter it already had, so running this against a hole whose
 * General Info is half filled in does not wipe what somebody typed.
 */
export function assignDiameters(
  intervals: readonly TubingInterval[],
  casingEquipments: CasingEquipment[],
  diameters: CasingDiameters,
): TubingInterval[] {
  const ordered = [...intervals].sort(
    (first, second) => first.sequence - second.sequence,
  );

  const reducerIndex = topReducerIndexOf(ordered, casingEquipments);

  const bySequence = new Map<number, number | null>();

  ordered.forEach((row, index) => {
    bySequence.set(
      row.sequence,
      diameterForIndex(index, reducerIndex, diameters),
    );
  });

  return intervals.map((row) => {
    const next = bySequence.get(row.sequence);

    return next === null || next === undefined
      ? row
      : { ...row, diameter: next };
  });
}

/**
 * The nominal sizes offered in the diameter dropdown.
 *
 * Taken from the tubing size reference table, with the hole's own two
 * sizes folded in: a hole may legitimately use a size the table has
 * not been given yet, and a dropdown that cannot show the value
 * already on the row is worse than a text box.
 *
 * Sorted and de-duplicated, because the same size reaching here from
 * two places is still one choice.
 */
export function diameterChoices(
  tubingSizes: readonly { nominalDn?: number | null }[],
  diameters: CasingDiameters,
  current?: number | null,
): number[] {
  const values = new Set<number>();

  for (const size of tubingSizes) {
    const value = Number(size.nominalDn);

    if (Number.isFinite(value) && value > 0) values.add(value);
  }

  for (const extra of [diameters.upper, diameters.lower, current]) {
    const value = Number(extra);

    if (Number.isFinite(value) && value > 0) values.add(value);
  }

  return [...values].sort((first, second) => first - second);
}
