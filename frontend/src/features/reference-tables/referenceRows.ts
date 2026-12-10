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
