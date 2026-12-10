// src/utils/reamingVisibility.ts
//
// Whether the reaming sheet applies to a hole at all.
//
// `GeneralInfo.isReaming` says whether the hole is reamed. The sheet
// itself ignored it: the page was reachable by typing the URL and from
// the instruction-sheet buttons on General Info, and it drew a reaming
// diagram - with a diameter and a depth - for a hole nobody will ream.
//
// The flag is optional on the record, so a sheet saved before it
// existed carries no value at all. That is deliberately read as "not
// reamed" rather than as "unknown, so show it anyway": the reaming
// fields on such a record were never filled in either, so the sheet
// would have nothing on it. Only an explicit `true` opens the page.
//
// Kept free of imports so it can be unit tested directly.

/**
 * Whether the reaming sheet should be offered for this hole.
 *
 * Strictly `=== true`: null and undefined are "never recorded", which
 * is not a reamed hole.
 */
export function isReamingApplicable(
  isReaming: boolean | null | undefined,
): boolean {
  return isReaming === true;
}

/**
 * The instruction sheets a hole actually has, given its record.
 *
 * Used for the buttons on General Info and for the Planning folder in
 * the sidebar, so the two cannot disagree about whether a hole has a
 * reaming sheet. The slug is optional because a sidebar entry that is
 * not hole-scoped carries a path instead; such an entry is never the
 * reaming sheet, so it always survives.
 *
 * Generic over the sheet shape so the caller keeps whatever else it
 * hangs off each entry (a label, a colour) and this only decides which
 * slugs survive. The list is returned unchanged when nothing is
 * filtered out, so an unreamed hole is the only case that differs.
 */
export function visibleInstructionSheets<T extends { slug?: string }>(
  sheets: readonly T[],
  isReaming: boolean | null | undefined,
): T[] {
  if (isReamingApplicable(isReaming)) return [...sheets];

  return sheets.filter((sheet) => sheet.slug !== REAMING_SHEET_SLUG);
}

/** The route prefix the reaming sheet is registered under in App.tsx. */
export const REAMING_SHEET_SLUG = "reaming-instruction";
