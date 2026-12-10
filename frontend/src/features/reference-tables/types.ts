/** Mirrors the backend's ReferenceTableRegistry. */

/**
 * Where a foreign-key column's values come from.
 *
 * `table` is the referenced table's key in the registry - the same
 * key fetchReferenceRows takes - rather than its SQL table name, so
 * the page can load it through the endpoint it already has.
 */
export type ReferenceLookup = {
  table: string;
  valueColumn: string;
  labelColumn: string;
};

export type ReferenceColumnKind = "Text" | "Number" | "Integer";

export type ReferenceColumn = {
  name: string;
  label: string;
  kind: ReferenceColumnKind;
  required: boolean;
  maxLength: number | null;
  /** A fixed set of allowed values, where the table has a CHECK. */
  options: string[] | null;

  /**
   * Where a foreign key's values come from, where the column is one.
   *
   * Distinct from `options`, which is a flat list of words from a
   * CHECK constraint and has no separate label. A foreign key stores
   * an id and has to show a name, so it needs the referenced table
   * and the two columns by name.
   *
   * Optional on the wire: a backend that has not shipped this yet
   * sends nothing, and the page falls back to the plain input it
   * showed before rather than rendering an empty dropdown.
   */
  lookup?: ReferenceLookup | null;
};

export type ReferenceTableDefinition = {
  key: string;
  title: string;
  group: string;
  table: string;
  keyColumn: string;
  columns: ReferenceColumn[];
  orderBy: string;
  allowDelete: boolean;
  /** Set when rows may be edited but not added or removed. */
  readOnlyReason: string | null;
};

/** A row is whatever columns its definition declares, plus its key. */
export type ReferenceRow = Record<string, string | number | null>;
