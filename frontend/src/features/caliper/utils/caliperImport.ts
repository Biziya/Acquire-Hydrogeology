import { buildCaliperRows } from "./caliperCalculations.ts";
import { findWellValue, parseLas } from "./lasParser.ts";

import type {
  CaliperImportMeta,
  CaliperParameters,
  CaliperRow,
} from "../types.ts";

export type CaliperLasImport = {
  rows: CaliperRow[];
  parameters: CaliperParameters;
  meta: CaliperImportMeta;
};

/**
 * Reads a LAS file's text into the editor's rows, parameters and import
 * metadata. The hole's own values win over what the LAS header says.
 * Throws when the file has no data section or no caliper curve.
 */
export function readCaliperLas(
  text: string,
  fileName: string,
  defaults: Partial<CaliperParameters>,
): CaliperLasImport {
  const las = parseLas(text);

  if (las.rows.length === 0) {
    throw new Error(
      "No data section found in the LAS file. Check that the file contains a ~A section.",
    );
  }

  const { rows: parsedRows, caliperCurveName, filledCount } =
    buildCaliperRows(las);

  if (parsedRows.length === 0) {
    throw new Error(
      "No caliper curve found in the LAS file. A curve named CAL is required.",
    );
  }

  const lasBitSize = Number(findWellValue(las, "BS"));

  const deepestDepth = parsedRows.reduce(
    (maximum, row) => Math.max(maximum, row.depth ?? 0),
    0,
  );

  return {
    rows: parsedRows,
    parameters: {
      bitDiameterMm:
        defaults.bitDiameterMm ??
        (Number.isFinite(lasBitSize) && lasBitSize > 0 ? lasBitSize : null),
      finalDepthM: defaults.finalDepthM ?? (deepestDepth > 0 ? deepestDepth : null),
      casingVolumeL: defaults.casingVolumeL ?? null,
    },
    meta: {
      fileName,
      wellName: findWellValue(las, "WELL"),
      company: findWellValue(las, "COMP"),
      field: findWellValue(las, "FLD"),
      date: findWellValue(las, "DATE"),
      startDepth: findWellValue(las, "STRT"),
      stopDepth: findWellValue(las, "STOP"),
      step: findWellValue(las, "STEP"),
      bitSize: findWellValue(las, "BS"),
      caliperCurve: caliperCurveName,
      rowCount: parsedRows.length,
      filledCount,
    },
  };
}
