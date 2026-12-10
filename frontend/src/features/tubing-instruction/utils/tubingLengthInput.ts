// src/utils/tubingLengthInput.ts
//
// Whether a joint's length is picked from a list or typed in.
//
// Most of the string is made of standard joints, so a dropdown of the
// lengths actually stocked - 5.73 m of PVC casing, the screen
// lengths, the cap - is both quicker and safer than a number box.
//
// A reducer is not one of those. It is a short fitting machined for
// the step between two diameters, and its length is rarely the same
// twice. It fell through to the PVC casing list, so the only lengths
// offered were full joints and there was no way to record the one in
// front of you.
//
// Kept free of imports so it can be unit tested directly.

import type { TubeShape } from "#features/well-diagram/utils/casingEquipment.ts";

/**
 * Whether this kind of joint takes a typed length rather than a
 * picked one.
 *
 * Only the reducer, for now. Everything else comes in stock lengths,
 * and a free number box on those invites a typo that a list prevents.
 */
export function usesFreeLength(shape: TubeShape): boolean {
  return shape === "wideCasing";
}

/**
 * The length a row should carry after its tube type changes.
 *
 * For a free-length joint the existing value is kept, whatever it is:
 * there is no sensible default for a reducer, and substituting the
 * longest PVC joint - which is what the list-based default did - put
 * 5.73 m against a fitting that is usually under a metre.
 *
 * For the rest, the current length is kept when the new type's list
 * offers it, and the list's own default used when it does not.
 */
export function lengthAfterTubeTypeChange(
  currentLength: number,
  nextShape: TubeShape,
  optionsForNextType: readonly number[],
  defaultForNextType: number,
): number {
  if (usesFreeLength(nextShape)) return currentLength;

  return optionsForNextType.includes(currentLength)
    ? currentLength
    : defaultForNextType;
}
