// src/utils/holeHeading.ts
//
// The Purpose and Date shown at the head of General Info.
//
// Both were effectively blank. Purpose read only `subPurpose`, so a
// hole whose type was recorded but whose sub-purpose was not showed
// nothing; Date was a hardcoded empty string, left over from when the
// project carried a date of its own.
//
// Both now come off the hole record, which the acQuire view supplies
// for every hole.
//
// Kept to one small module so the two rules live beside each other -
// they are the same kind of decision about the same record.

import { formatDate } from "#shared/utils/format.ts";

const SEPARATOR = " — ";

/** The EMPTY marker format.ts returns for something unprintable. */
const FORMAT_EMPTY = "-";

function clean(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * What the hole is for, as one line.
 *
 * "Technology — Injector": the type first, then what it is for.
 * Either half alone is shown on its own rather than with a dangling
 * dash, because plenty of holes have only one recorded.
 *
 * Both are free text on the hole, so nothing is capitalised or
 * rewritten here - what acQuire holds is what the sheet shows.
 */
export function holePurposeText(hole: {
  holePurpose?: string | null;
  subPurpose?: string | null;
}): string {
  const parts = [clean(hole.holePurpose), clean(hole.subPurpose)].filter(
    (part) => part !== "",
  );

  /*
   * De-duplicated: some holes carry the same word in both columns,
   * and "Injector — Injector" reads like a fault.
   */
  const unique = [...new Set(parts)];

  return unique.join(SEPARATOR);
}

/**
 * The hole's start date, as the sheet should print it.
 *
 * Formatted where the value is a date, and shown AS WRITTEN where it
 * is not. The column is nvarchar in the view and acQuire has "~2019"
 * and "TBC" in it - formatDate turns those into a dash, which throws
 * away the only thing anybody recorded. An approximate date is worth
 * more on a drilling record than a dash.
 */
export function holeStartDateText(hole: {
  startDate?: string | null;
}): string {
  const raw = clean(hole.startDate);

  if (raw === "") return "";

  const formatted = formatDate(raw);

  return formatted === FORMAT_EMPTY ? raw : formatted;
}
