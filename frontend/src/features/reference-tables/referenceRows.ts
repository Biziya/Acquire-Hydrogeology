// Row identity in the reference table editor: which rows are new, and
// the key each row is known by.

import type { ReferenceRow } from "./types";

export const NEW_ROW_PREFIX = "new:";

export function isNewRow(id: string) {
  return id.startsWith(NEW_ROW_PREFIX);
}

/** A row's key, read from the table's key column ("Id" when unknown). */
export function keyOfRow(
  row: ReferenceRow,
  keyColumn: string | undefined,
): string {
  return String(row[keyColumn ?? "Id"] ?? "");
}

/**
 * Whether the edited rows differ from the loaded ones, by their JSON.
 *
 * The same answer as comparing the two whole arrays as JSON, but an edit
 * replaces only the row it touches, so rows that are still the loaded
 * object are skipped instead of serialised on every keystroke.
 */
export function rowsDiffer(
  rows: readonly ReferenceRow[],
  original: readonly ReferenceRow[],
): boolean {
  if (rows === original) return false;
  if (rows.length !== original.length) return true;

  return rows.some(
    (row, index) =>
      row !== original[index] &&
      JSON.stringify(row) !== JSON.stringify(original[index]),
  );
}
