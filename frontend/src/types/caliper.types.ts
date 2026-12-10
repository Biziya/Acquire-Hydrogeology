export const LAS_DEFAULT_NULL_VALUE = -999.25;

export type LasHeaderItem = {
  mnemonic: string;
  unit: string;
  value: string;
  description: string;
};

export type LasCurve = {
  mnemonic: string;
  unit: string;
  description: string;
  columnIndex: number;
};

export type LasFile = {
  version: string;
  isWrapped: boolean;
  nullValue: number;
  well: LasHeaderItem[];
  curves: LasCurve[];
  rows: number[][];
};

/**
 * One row of the Caliper sheet.
 *
 * Columns follow the masterfile exactly:
 *   A depth (m), B caliper (mm), C volume per step (l), D cumulative from bottom (l)
 */
export type CaliperRow = {
  id: string;

  depth: number | null;
  caliper: number | null;

  /** C: computed, never edited directly. */
  stepVolume: number | null;

  /** D: computed, never edited directly. */
  cumulativeVolume: number | null;

  /** True when the LAS value was the NULL marker and we filled it. */
  isFilled: boolean;

  /** The first row only exists so the first real step has a previous depth. */
  isSeed: boolean;

  /** True when the value differs from the imported LAS value. */
  isEdited: boolean;
};

export type CaliperParameters = {
  /** Bit / reaming diameter in mm, used for the theoretical volume. */
  bitDiameterMm: number | null;

  /** Final depth in m, used for the theoretical volume. */
  finalDepthM: number | null;

  /** Total casing volume in litres. */
  casingVolumeL: number | null;
};

export type CaliperSummary = {
  totalTheoreticalVolumeL: number | null;
  totalBoreholeVolumeL: number | null;
  totalCasingVolumeL: number | null;
  totalAnnularVolumeL: number | null;
};

export type CaliperImportMeta = {
  fileName: string;
  wellName: string;
  company: string;
  field: string;
  date: string;
  startDepth: string;
  stopDepth: string;
  step: string;
  bitSize: string;
  caliperCurve: string;
  rowCount: number;
  filledCount: number;
};

/* ------------------------------------------------------------------ */
/* The stored log                                                      */
/* ------------------------------------------------------------------ */

/**
 * One reading as the API holds it.
 *
 * Deliberately narrower than CaliperRow: stepVolume and cumulativeVolume
 * are computed from depth and caliper, and every total on the page is a
 * sum over them, so the server stores neither. They are recomputed on
 * load, which is also why the Completion and Final reports have no
 * tables of their own.
 */
export type CaliperReadingModel = {
  id: string;
  caliperLogId: string;

  depth: number;
  caliper: number | null;

  /** The value before any edit, so "Reset to imported" survives a reload. */
  importedCaliper: number | null;

  isFilled: boolean;
  isEdited: boolean;
  isSeed: boolean;
};

/** The caliper log for one hole, as the API holds it. */
export type CaliperLogModel = {
  id: string;
  drillHoleId: string;

  fileName: string | null;
  wellName: string | null;
  company: string | null;
  field: string | null;
  lasDate: string | null;
  caliperCurve: string | null;
  nullValue: number | null;

  bitDiameterMm: number | null;
  finalDepthM: number | null;
  casingVolumeL: number | null;

  importedDate: string | null;

  readings: CaliperReadingModel[];
};
