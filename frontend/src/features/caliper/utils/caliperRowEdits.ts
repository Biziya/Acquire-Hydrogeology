import { createCaliperRowId, recalculateRows } from "./caliperCalculations.ts";

import type { CaliperRow } from "../types.ts";

export type EditableCaliperField = "depth" | "caliper";

/** Sets one cell, marking the row edited; a typed caliper is no longer a filled one. */
export function withEditedCell(
  current: CaliperRow[],
  rowId: string,
  field: EditableCaliperField,
  value: number | null,
): CaliperRow[] {
  return recalculateRows(
    current.map((row) =>
      row.id === rowId
        ? {
            ...row,
            [field]: value,
            isFilled: field === "caliper" ? false : row.isFilled,
            isEdited: true,
          }
        : row,
    ),
  );
}

/** Inserts a copy of a row's readings after it (or after the last row). */
export function withInsertedRow(
  current: CaliperRow[],
  afterRowId?: string,
): CaliperRow[] {
  const index = afterRowId
    ? current.findIndex((row) => row.id === afterRowId)
    : current.length - 1;

  const previousRow = current[index];

  const newRow: CaliperRow = {
    id: createCaliperRowId(),
    depth: previousRow?.depth ?? null,
    caliper: previousRow?.caliper ?? null,
    stepVolume: null,
    cumulativeVolume: null,
    isFilled: false,
    isSeed: false,
    isEdited: true,
  };

  const next = [...current];
  next.splice(index + 1, 0, newRow);

  return recalculateRows(next);
}

export function withoutRow(current: CaliperRow[], rowId: string): CaliperRow[] {
  return recalculateRows(current.filter((row) => row.id !== rowId));
}

/**
 * Match the database's nonnegative-depth and unique-depth rules before
 * making a request. This also covers rows manually added or edited.
 */
export function assertSaveableDepths(rows: CaliperRow[]): void {
  const seenDepths = new Set<number>();
  for (const row of rows) {
    if (row.depth === null) continue;
    if (!Number.isFinite(row.depth) || row.depth < 0) {
      throw new Error(`Invalid caliper depth: ${row.depth}. Depth must be non-negative.`);
    }
    const depthKey = Math.round((row.depth + Number.EPSILON) * 1000);
    if (seenDepths.has(depthKey)) {
      throw new Error(`Duplicate caliper depth: ${row.depth} m. Each reading depth must be unique to 0.001 m.`);
    }
    seenDepths.add(depthKey);
  }
}
