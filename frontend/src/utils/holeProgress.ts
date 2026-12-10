// src/utils/holeProgress.ts
//
// How far a hole has got, from the two dates acQuire's collar view carries.
//
// This exists so the Summary can answer "which holes are we working on
// right now". It reads startDate and endDate off the hole record,
// which the view returns for every hole in the campaign - no sheets
// are fetched. That matters: the Summary only loads the six sheets of
// the page being looked at, so anything derived from them could only
// ever filter the twenty-five rows on screen. These two can filter
// thousands.
//
// A warning carried over from the Drillhole type: both columns are
// nvarchar in the view and are NOT guaranteed to hold a date. acQuire
// has "~2019", "TBC" and empty strings in there. So nothing here
// parses them. The only question asked is whether something was
// written, which is exactly the question "has drilling finished?"
// needs - and it cannot be wrong about a date it never read.
//
// Kept free of imports so it can be unit tested directly.

export type HoleProgress =
  | "not-started"
  | "in-progress"
  | "finished"
  /** An end date with no start - contradictory, so it is kept apart. */
  | "unknown";

/** Whether the view actually recorded something in this column. */
function isRecorded(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trim() !== "";
}

/**
 * Where a hole has got to.
 *
 * "in-progress" is the one people ask for: started and not yet
 * finished. The other three exist so that is a real answer rather
 * than "everything else", because a hole nobody has begun and a hole
 * with contradictory dates are both not-in-progress for quite
 * different reasons.
 */
export function holeProgress(hole: {
  startDate?: string | null;
  endDate?: string | null;
}): HoleProgress {
  const started = isRecorded(hole.startDate);
  const finished = isRecorded(hole.endDate);

  if (started && finished) return "finished";
  if (started) return "in-progress";

  /*
   * An end date with no start. Nonsense, and common enough in data
   * loaded from old spreadsheets to be worth naming rather than
   * quietly counting as finished - somebody looking for stragglers
   * wants to see it.
   */
  if (finished) return "unknown";

  return "not-started";
}

/** The filter value meaning "do not filter on progress". */
export const ANY_PROGRESS = "";

/**
 * Filters holes by how far they have got.
 *
 * An empty filter returns the list unchanged, matching how the
 * campaign and hole-type filters already behave.
 */
export function filterByProgress<
  T extends { hole: { startDate?: string | null; endDate?: string | null } },
>(options: readonly T[], progress: string): T[] {
  if (progress === ANY_PROGRESS) return [...options];

  return options.filter((option) => holeProgress(option.hole) === progress);
}

/**
 * Matches a hole id against what somebody typed.
 *
 * Case-insensitive and anywhere in the id, not just at the start:
 * these ids are long and structured - IZO_450_056_39_B - and the part
 * being looked for is usually in the middle.
 *
 * Whitespace around the search is ignored, because it arrives from a
 * paste as often as from the keyboard.
 */
export function matchesHoleId(holeId: string, search: string): boolean {
  const needle = search.trim().toLowerCase();

  if (needle === "") return true;

  return holeId.toLowerCase().includes(needle);
}

/** Filters holes by a typed fragment of their id. */
export function filterByHoleId<T extends { hole: { holeId: string } }>(
  options: readonly T[],
  search: string,
): T[] {
  if (search.trim() === "") return [...options];

  return options.filter((option) => matchesHoleId(option.hole.holeId, search));
}
