// src/utils/casingPurpose.ts
//
// What a hole's purpose implies about its casing string.
//
//   An injector is one diameter the whole way down, so it has no
//   reducer and no second casing size to record.
//
//   A producer steps, so it has a reducer, and its upper and lower
//   casings are genuinely different.
//
// The purpose comes from acQuire's SubPurpose column, which is free
// text, so a value this does not recognise means "no opinion" rather
// than "no reducer" - guessing would be worse than asking.
//
// Kept free of imports so it can be unit tested directly.

/** What the purpose says the reducer should be, or null if it says nothing. */
export function expectedReducer(
  subPurpose: string | null | undefined,
): boolean | null {
  const value = subPurpose?.trim().toLowerCase();

  if (!value) return null;

  /*
   * Matched on the opening word rather than the whole string, so
   * "Producer - deep" and "Injector (test)" are still recognised.
   * Anything else leaves the choice to the user.
   */
  if (value.startsWith("producer")) return true;
  if (value.startsWith("injector")) return false;

  return null;
}

/** Why the reducer is set the way it is, for the sheet to show. */
export function reducerReason(
  subPurpose: string | null | undefined,
): string | null {
  const expected = expectedReducer(subPurpose);

  if (expected === null) return null;

  const purpose = subPurpose?.trim();

  return expected
    ? `A ${purpose?.toLowerCase()} steps, so it has a reducer and two casing sizes.`
    : `An ${purpose?.toLowerCase()} is one diameter all the way down, so it has no reducer.`;
}

/**
 * Whether what is recorded contradicts what the purpose implies.
 *
 * Reported rather than enforced: a hole may genuinely be an exception,
 * and silently rewriting a value somebody chose is worse than saying
 * the two disagree.
 */
export function contradictsPurpose(
  subPurpose: string | null | undefined,
  isCrossoverReducer: boolean | null | undefined,
): boolean {
  const expected = expectedReducer(subPurpose);

  if (expected === null) return false;

  // Never set is not a contradiction; it is simply unanswered.
  if (isCrossoverReducer === null || isCrossoverReducer === undefined) {
    return false;
  }

  return expected !== isCrossoverReducer;
}
