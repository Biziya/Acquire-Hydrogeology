// src/utils/masterfile/sheetGrid.ts
//
// A workbook reduced to plain values.
//
// Everything downstream of the file reader works on this shape rather
// than on a spreadsheet library's objects, so the parser can be unit
// tested with literal arrays and does not care how the file was opened.
//
// Kept free of imports so it can be unit tested directly.

/** One cell. Dates arrive already converted; formulas as their last value. */
export type CellValue = string | number | boolean | Date | null;

/** One sheet: rows of cells, zero-indexed, ragged rows allowed. */
export type SheetGrid = CellValue[][];

/** A workbook, keyed by sheet name. */
export type WorkbookGrid = Record<string, SheetGrid>;

/** The value at a zero-indexed row and column, or null past the edge. */
export function cellAt(
  grid: SheetGrid | undefined,
  row: number,
  column: number,
): CellValue {
  return grid?.[row]?.[column] ?? null;
}

/**
 * The value at an A1 reference, so extractors can quote the address the
 * sheet itself shows rather than a pair of offsets nobody can check.
 */
export function cellRef(
  grid: SheetGrid | undefined,
  reference: string,
): CellValue {
  const match = /^([A-Z]+)(\d+)$/.exec(reference.toUpperCase());

  if (!match) return null;

  let column = 0;

  for (const character of match[1]) {
    column = column * 26 + (character.charCodeAt(0) - 64);
  }

  return cellAt(grid, Number(match[2]) - 1, column - 1);
}

/** Trimmed text, or null for a blank cell. Numbers become their digits. */
export function asText(value: CellValue): string | null {
  if (value === null || value === undefined) return null;

  if (value instanceof Date) return value.toISOString();

  const text = String(value).trim();

  /*
   * Excel leaves the last calculated value in the file, errors
   * included. They are not data and must not reach the database.
   */
  if (text === "" || text.startsWith("#")) return null;

  return text;
}

/** A finite number, or null. Accepts "1 234,5" as well as 1234.5. */
export function asNumber(value: CellValue): number | null {
  if (value === null || value === undefined) return null;

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (value instanceof Date) return null;

  const text = asText(value);
  if (text === null) return null;

  // Thin spaces and non-breaking spaces turn up in numbers typed by
  // hand; a comma decimal separator does too.
  const normalised = text.replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");

  const parsed = Number(normalised);

  return Number.isFinite(parsed) ? parsed : null;
}

/** An ISO timestamp, or null. */
export function asDateTime(value: CellValue): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  const text = asText(value);
  if (text === null) return null;

  const parsed = new Date(text);

  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/** A yes/no cell. "Yes", "Y", "True", "1" all read as true. */
export function asBoolean(value: CellValue): boolean | null {
  if (typeof value === "boolean") return value;

  const text = asText(value)?.toLowerCase();
  if (text === null || text === undefined) return null;

  if (["yes", "y", "true", "1", "x"].includes(text)) return true;
  if (["no", "n", "false", "0"].includes(text)) return false;

  return null;
}

/**
 * Reads a two-column key/value block into a map.
 *
 * General_Info is laid out this way, and reading it by label rather
 * than by row number means a sheet that gains or loses a row still
 * imports. Labels are lower-cased and squeezed so "Final Depth
 * Instruction" and "final depth  instruction" are the same key.
 */
export function readLabelledValues(
  grid: SheetGrid | undefined,
  { labelColumn = 0, valueColumn = 1 } = {},
): Map<string, CellValue> {
  const values = new Map<string, CellValue>();

  if (!grid) return values;

  for (const row of grid) {
    const label = asText(row?.[labelColumn] ?? null);

    if (label === null) continue;

    const key = normaliseLabel(label);

    // First wins: a label repeated further down is a drawing caption,
    // not a second value for the same field.
    if (!values.has(key)) values.set(key, row?.[valueColumn] ?? null);
  }

  return values;
}

/** The form labels are compared in: lower case, single spaces. */
export function normaliseLabel(label: string): string {
  return label
    .toLowerCase()
    .replace(/[\s\u00a0]+/g, " ")
    .replace(/[:°]/g, "")
    .trim();
}

/**
 * Looks a label up, trying each alias in turn.
 *
 * Masterfile wording drifts between versions - "Setller" and "Settler",
 * "Drilling subcontractor" and "Subcontractor" - so a field names every
 * spelling it has been seen under rather than breaking on the first
 * rename.
 */
export function labelled(
  values: Map<string, CellValue>,
  ...aliases: string[]
): CellValue {
  for (const alias of aliases) {
    const key = normaliseLabel(alias);

    if (values.has(key)) return values.get(key) ?? null;
  }

  /*
   * Nothing matched outright, so try a prefix match: the sheet writes
   * "Top Screen Realised - from ground" where the field is known as
   * "Top Screen Realised".
   */
  for (const alias of aliases) {
    const key = normaliseLabel(alias);

    for (const [storedKey, value] of values) {
      if (storedKey.startsWith(key)) return value;
    }
  }

  return null;
}
