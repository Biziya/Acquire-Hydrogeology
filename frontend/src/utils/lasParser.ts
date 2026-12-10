import {
  LAS_DEFAULT_NULL_VALUE,
  type LasCurve,
  type LasFile,
  type LasHeaderItem,
} from "../types/caliper.types.ts";

type SectionName = "version" | "well" | "curve" | "parameter" | "other" | "data";

function resolveSection(line: string): SectionName {
  const letter = line.slice(1, 2).toUpperCase();

  switch (letter) {
    case "V":
      return "version";
    case "W":
      return "well";
    case "C":
      return "curve";
    case "P":
      return "parameter";
    case "O":
      return "other";
    case "A":
      return "data";
    default:
      return "other";
  }
}

/**
 * Header lines look like:
 *   STRT.M  159   :START DEPTH
 *   CAL.MM        : 4   No Description Available
 */
function parseHeaderLine(line: string): LasHeaderItem | null {
  const colonIndex = line.indexOf(":");

  const left = colonIndex >= 0 ? line.slice(0, colonIndex) : line;
  const description = colonIndex >= 0 ? line.slice(colonIndex + 1).trim() : "";

  const dotIndex = left.indexOf(".");

  if (dotIndex < 0) {
    return null;
  }

  const mnemonic = left.slice(0, dotIndex).trim();

  if (!mnemonic) {
    return null;
  }

  const afterDot = left.slice(dotIndex + 1);
  const unitMatch = afterDot.match(/^(\S*)\s*(.*)$/);

  return {
    mnemonic,
    unit: (unitMatch?.[1] ?? "").trim(),
    value: (unitMatch?.[2] ?? "").trim(),
    description,
  };
}

function toNumber(token: string): number {
  const parsed = Number(token);

  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function parseLas(text: string): LasFile {
  const lines = text.split(/\r?\n/);

  let section: SectionName = "other";

  let version = "";
  let isWrapped = false;
  let nullValue = LAS_DEFAULT_NULL_VALUE;

  const well: LasHeaderItem[] = [];
  const curves: LasCurve[] = [];
  const rows: number[][] = [];

  let wrappedRow: number[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    if (line.startsWith("~")) {
      section = resolveSection(line);
      continue;
    }

    if (section === "data") {
      const values = line.split(/\s+/).map(toNumber);

      if (values.length === 0 || values.every(Number.isNaN)) {
        continue;
      }

      if (!isWrapped) {
        rows.push(values);
        continue;
      }

      wrappedRow = wrappedRow.concat(values);

      if (curves.length > 0 && wrappedRow.length >= curves.length) {
        rows.push(wrappedRow.slice(0, curves.length));
        wrappedRow = [];
      }

      continue;
    }

    const item = parseHeaderLine(line);

    if (!item) {
      continue;
    }

    if (section === "version") {
      if (item.mnemonic.toUpperCase() === "VERS") {
        version = item.value;
      }

      if (item.mnemonic.toUpperCase() === "WRAP") {
        isWrapped = item.value.toUpperCase().startsWith("Y");
      }

      continue;
    }

    if (section === "well") {
      well.push(item);

      if (item.mnemonic.toUpperCase() === "NULL") {
        const parsed = Number(item.value);

        if (Number.isFinite(parsed)) {
          nullValue = parsed;
        }
      }

      continue;
    }

    if (section === "curve") {
      curves.push({
        mnemonic: item.mnemonic,
        unit: item.unit,
        description: item.description,
        columnIndex: curves.length,
      });
    }
  }

  if (isWrapped && wrappedRow.length > 0 && curves.length > 0) {
    rows.push(wrappedRow.slice(0, curves.length));
  }

  return {
    version,
    isWrapped,
    nullValue,
    well,
    curves,
    rows,
  };
}

export function findWellValue(las: LasFile, mnemonic: string): string {
  const target = mnemonic.toUpperCase();

  return (
    las.well.find((item) => item.mnemonic.toUpperCase() === target)?.value ?? ""
  );
}

export function findDepthCurveIndex(las: LasFile): number {
  const index = las.curves.findIndex((curve) => {
    const mnemonic = curve.mnemonic.toUpperCase();

    return mnemonic === "DEPT" || mnemonic === "DEPTH" || mnemonic === "MD";
  });

  return index >= 0 ? index : 0;
}

/**
 * The caliper curve is normally CAL, but tools also emit CAL1/CALI/CAL3.
 */
export function findCaliperCurveIndex(las: LasFile): number {
  const exact = las.curves.findIndex(
    (curve) => curve.mnemonic.toUpperCase() === "CAL",
  );

  if (exact >= 0) {
    return exact;
  }

  return las.curves.findIndex((curve) =>
    curve.mnemonic.toUpperCase().startsWith("CAL"),
  );
}
