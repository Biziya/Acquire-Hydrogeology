// src/utils/masterfile/readWorkbook.ts
//
// Reads an .xlsx/.xlsm into plain values.
//
// A spreadsheet file is a zip of XML, and all this needs from it is the
// sheet names and the cell values. That is a small enough job to do
// directly, which avoids pulling in a full spreadsheet library: the one
// on npm carries two unpatched high-severity advisories and is no
// longer published there, and this import takes files from users.
//
// Macros are never touched. The VBA project is just another entry in
// the zip and is ignored, so an .xlsm is read exactly like an .xlsx.

import { unzipSync, strFromU8 } from "fflate";

import type { CellValue, SheetGrid, WorkbookGrid } from "./sheetGrid.ts";

/**
 * A spreadsheet is a zip. Rejecting anything else up front keeps a
 * mis-picked file from reaching the unzipper at all.
 */
const ZIP_MAGIC = [0x50, 0x4b];

/**
 * Ceiling on the file we will open.
 *
 * A masterfile with a full caliper log runs to a couple of megabytes;
 * this leaves generous headroom while keeping a mis-picked video or
 * disk image from being unzipped in the browser's main thread.
 */
export const MAX_WORKBOOK_BYTES = 40 * 1024 * 1024;

export class WorkbookReadError extends Error {}

/** Excel's epoch. Day 1 is 1900-01-01, with the famous phantom leap day. */
const EXCEL_EPOCH_UTC = Date.UTC(1899, 11, 30);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** A date-formatted cell's serial number, as a real date. */
export function excelSerialToDate(serial: number): Date {
  return new Date(EXCEL_EPOCH_UTC + Math.round(serial * MS_PER_DAY));
}

/** Turns "A12" into a zero-indexed column number. */
export function columnOf(reference: string): number {
  let column = 0;

  for (const character of reference) {
    const code = character.charCodeAt(0);

    if (code < 65 || code > 90) break;

    column = column * 26 + (code - 64);
  }

  return column - 1;
}

/** Turns "A12" into a zero-indexed row number. */
export function rowOf(reference: string): number {
  const digits = /\d+/.exec(reference);

  return digits ? Number(digits[0]) - 1 : -1;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCodePoint(parseInt(code, 16)),
    )
    // Ampersand last, or the escapes above would be decoded twice.
    .replace(/&amp;/g, "&");
}

/** The shared string table, which is where most text actually lives. */
function parseSharedStrings(xml: string | null): string[] {
  if (!xml) return [];

  return [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((entry) => {
    /*
     * A string may be split across several runs when parts of it are
     * styled differently; the runs concatenate into the value.
     */
    const pieces = [...entry[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(
      (piece) => decodeEntities(piece[1]),
    );

    return pieces.join("");
  });
}

/**
 * Which number formats mean "this is a date".
 *
 * A date cell is a number plus a format, so the format ids have to be
 * read to tell 45000 the serial date from 45000 the depth. The built-in
 * date formats are 14-22 and 45-47; anything custom is spotted by the
 * date tokens in its format string.
 */
function parseDateStyles(stylesXml: string | null): Set<number> {
  const dateStyles = new Set<number>();

  if (!stylesXml) return dateStyles;

  const builtInDateFormats = new Set([
    14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47,
  ]);

  const customDateFormats = new Set<number>();

  for (const format of stylesXml.matchAll(
    /<numFmt[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g,
  )) {
    const code = decodeEntities(format[2]);

    // [h] and the like are durations; y/d/m with no decimals are dates.
    if (/[ymdhs]/i.test(code) && !/^[#0.,%\s]*$/.test(code)) {
      customDateFormats.add(Number(format[1]));
    }
  }

  const cellXfs = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(stylesXml);

  if (!cellXfs) return dateStyles;

  [...cellXfs[1].matchAll(/<xf[^>]*>/g)].forEach((xf, index) => {
    const numFmtId = /numFmtId="(\d+)"/.exec(xf[0]);

    if (!numFmtId) return;

    const id = Number(numFmtId[1]);

    if (builtInDateFormats.has(id) || customDateFormats.has(id)) {
      dateStyles.add(index);
    }
  });

  return dateStyles;
}

/** One worksheet's cells, as a ragged grid. */
function parseSheet(
  xml: string,
  sharedStrings: string[],
  dateStyles: Set<number>,
): SheetGrid {
  const grid: SheetGrid = [];

  /*
   * The attribute run is lazy, and the trailing slash of a self-closing
   * cell is consumed before the alternation. Greedy matching ate that
   * slash, so `<c r="A1"/>` fell through to the `>` branch and swallowed
   * everything up to the NEXT cell's closing tag - which quietly lost
   * the value of every cell following an empty one.
   */
  for (const cell of xml.matchAll(/<c\b([^>]*?)\s*(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const attributes = cell[1];
    const body = cell[2] ?? "";

    const reference = /r="([A-Z]+\d+)"/.exec(attributes)?.[1];
    if (!reference) continue;

    const row = rowOf(reference);
    const column = columnOf(reference);
    if (row < 0 || column < 0) continue;

    const type = /t="([^"]+)"/.exec(attributes)?.[1] ?? "n";
    const styleIndex = Number(/s="(\d+)"/.exec(attributes)?.[1] ?? "-1");

    let value: CellValue = null;

    if (type === "inlineStr") {
      const pieces = [...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((p) =>
        decodeEntities(p[1]),
      );

      value = pieces.join("") || null;
    } else {
      const raw = /<v[^>]*>([\s\S]*?)<\/v>/.exec(body)?.[1];

      if (raw !== undefined) {
        const text = decodeEntities(raw);

        if (type === "s") {
          value = sharedStrings[Number(text)] ?? null;
        } else if (type === "e") {
          /*
           * A cached formula error - #VALUE!, #DIV/0!, #NAME? - which
           * the masterfile carries in several places. Kept as its text
           * so the value helpers can reject it rather than silently
           * reading it as data.
           */
          value = text;
        } else if (type === "b") {
          value = text === "1";
        } else if (type === "str") {
          value = text;
        } else {
          const numeric = Number(text);

          value = Number.isFinite(numeric)
            ? dateStyles.has(styleIndex)
              ? excelSerialToDate(numeric)
              : numeric
            : null;
        }
      }
    }

    if (value === null) continue;

    while (grid.length <= row) grid.push([]);

    const target = grid[row];
    while (target.length <= column) target.push(null);

    target[column] = value;
  }

  return grid;
}

/** Sheet name to its part path, in the order the workbook lists them. */
function parseSheetIndex(
  workbookXml: string,
  relsXml: string | null,
): { name: string; path: string }[] {
  const relationships = new Map<string, string>();

  if (relsXml) {
    for (const rel of relsXml.matchAll(/<Relationship\b([^>]*)\/>/g)) {
      const id = /Id="([^"]+)"/.exec(rel[1])?.[1];
      const target = /Target="([^"]+)"/.exec(rel[1])?.[1];

      if (id && target) {
        relationships.set(id, target.replace(/^\/?(xl\/)?/, ""));
      }
    }
  }

  const sheets: { name: string; path: string }[] = [];

  [...workbookXml.matchAll(/<sheet\b([^>]*)\/>/g)].forEach((sheet, index) => {
    const name = /name="([^"]*)"/.exec(sheet[1])?.[1];
    if (!name) return;

    const relationshipId = /r:id="([^"]+)"/.exec(sheet[1])?.[1];

    const path =
      (relationshipId && relationships.get(relationshipId)) ??
      `worksheets/sheet${index + 1}.xml`;

    sheets.push({ name: decodeEntities(name), path });
  });

  return sheets;
}

/** Reads a workbook's bytes into plain values, sheet by sheet. */
export function readWorkbookGrid(bytes: Uint8Array): WorkbookGrid {
  if (bytes.length === 0) {
    throw new WorkbookReadError("That file is empty.");
  }

  if (bytes.length > MAX_WORKBOOK_BYTES) {
    throw new WorkbookReadError(
      "That file is larger than 40 MB, which is far bigger than a masterfile. Check it is the right file.",
    );
  }

  if (bytes[0] !== ZIP_MAGIC[0] || bytes[1] !== ZIP_MAGIC[1]) {
    throw new WorkbookReadError(
      "That is not an Excel workbook. Expected an .xlsx or .xlsm file.",
    );
  }

  let entries: Record<string, Uint8Array>;

  try {
    entries = unzipSync(bytes);
  } catch {
    throw new WorkbookReadError(
      "That workbook could not be opened. It may be corrupt, or password protected.",
    );
  }

  const read = (path: string): string | null => {
    const entry = entries[path];

    return entry ? strFromU8(entry) : null;
  };

  const workbookXml = read("xl/workbook.xml");

  if (!workbookXml) {
    throw new WorkbookReadError(
      "That workbook has no sheets. It may be corrupt.",
    );
  }

  const sharedStrings = parseSharedStrings(read("xl/sharedStrings.xml"));
  const dateStyles = parseDateStyles(read("xl/styles.xml"));

  const index = parseSheetIndex(workbookXml, read("xl/_rels/workbook.xml.rels"));

  const grids: WorkbookGrid = {};

  for (const sheet of index) {
    const xml = read(`xl/${sheet.path}`);

    grids[sheet.name] = xml
      ? parseSheet(xml, sharedStrings, dateStyles)
      : [];
  }

  return grids;
}
