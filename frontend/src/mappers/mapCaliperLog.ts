import { recalculateRows } from "../utils/caliperCalculations";

import type {
  CaliperImportMeta,
  CaliperLogModel,
  CaliperParameters,
  CaliperRow,
} from "../types/caliper.types";

/**
 * Between the caliper log the API stores and the rows the page edits.
 *
 * The two shapes differ on purpose. The server holds only what was
 * measured; the per-step and cumulative volumes are derived from depth
 * and caliper, and the totals are sums over those, so storing them would
 * create a second copy of the truth that could drift. They are
 * recomputed here on the way in.
 */

type ToApiInput = {
  drillHoleId: string;
  /** The stored log's id, blank on a first save. */
  logId: string;
  rows: CaliperRow[];
  /** The rows as imported, which supply each row's pre-edit value. */
  importedRows: CaliperRow[];
  meta: CaliperImportMeta | null;
  parameters: CaliperParameters;
  importedDate: string | null;
};

export function toCaliperLogModel({
  drillHoleId,
  logId,
  rows,
  importedRows,
  meta,
  parameters,
  importedDate,
}: ToApiInput): CaliperLogModel {
  const importedById = new Map(importedRows.map((row) => [row.id, row]));

  return {
    id: logId,
    drillHoleId,

    fileName: meta?.fileName ?? null,
    wellName: meta?.wellName ?? null,
    company: meta?.company ?? null,
    field: meta?.field ?? null,
    lasDate: meta?.date ?? null,
    caliperCurve: meta?.caliperCurve ?? null,

    // The LAS null marker is parsed per file; the page does not surface
    // it, so the default is carried through rather than invented.
    nullValue: null,

    bitDiameterMm: parameters.bitDiameterMm,
    finalDepthM: parameters.finalDepthM,
    casingVolumeL: parameters.casingVolumeL,

    importedDate,

    readings: rows
      // Depth is NOT NULL on the table and half the clustered key, so a
      // row with no depth has nowhere to go. A half-entered row that was
      // never completed is dropped rather than failing the whole save.
      .filter((row): row is CaliperRow & { depth: number } => row.depth !== null)
      .map((row) => ({
        id: row.id,
        caliperLogId: logId,
        depth: row.depth,
        caliper: row.caliper,
        importedCaliper: importedById.get(row.id)?.caliper ?? null,
        isFilled: row.isFilled,
        isEdited: row.isEdited,
        isSeed: row.isSeed,
      })),
  };
}

export type CaliperLogState = {
  logId: string;
  rows: CaliperRow[];
  /** What "Reset to imported" restores, rebuilt from importedCaliper. */
  importedRows: CaliperRow[];
  meta: CaliperImportMeta | null;
  parameters: CaliperParameters;
  importedDate: string | null;
};

export function fromCaliperLogModel(log: CaliperLogModel): CaliperLogState {
  const rows: CaliperRow[] = log.readings.map((reading) => ({
    id: reading.id,
    depth: reading.depth,
    caliper: reading.caliper,
    stepVolume: null,
    cumulativeVolume: null,
    isFilled: reading.isFilled,
    isSeed: reading.isSeed,
    isEdited: reading.isEdited,
  }));

  /*
   * The imported set is reconstructed from each reading's stored
   * pre-edit value, which is the whole reason that column exists:
   * without it, Reset to imported would only work until the page was
   * left.
   */
  const importedRows: CaliperRow[] = log.readings.map((reading) => ({
    id: reading.id,
    depth: reading.depth,
    caliper: reading.importedCaliper,
    stepVolume: null,
    cumulativeVolume: null,
    isFilled: reading.isFilled,
    isSeed: reading.isSeed,
    isEdited: false,
  }));

  const filledCount = log.readings.filter((reading) => reading.isFilled).length;

  const meta: CaliperImportMeta | null = log.fileName
    ? {
        fileName: log.fileName,
        wellName: log.wellName ?? "",
        company: log.company ?? "",
        field: log.field ?? "",
        date: log.lasDate ?? "",
        // The LAS header's own start/stop/step are not stored: they
        // describe the file, and the readings themselves are now the
        // record. Derived from the readings so the card still fills in.
        startDepth: String(log.readings[0]?.depth ?? ""),
        stopDepth: String(log.readings[log.readings.length - 1]?.depth ?? ""),
        step: "",
        bitSize: log.bitDiameterMm === null ? "" : String(log.bitDiameterMm),
        caliperCurve: log.caliperCurve ?? "",
        rowCount: log.readings.length,
        filledCount,
      }
    : null;

  return {
    logId: log.id,
    rows: recalculateRows(rows),
    importedRows: recalculateRows(importedRows),
    meta,
    parameters: {
      bitDiameterMm: log.bitDiameterMm,
      finalDepthM: log.finalDepthM,
      casingVolumeL: log.casingVolumeL,
    },
    importedDate: log.importedDate,
  };
}
