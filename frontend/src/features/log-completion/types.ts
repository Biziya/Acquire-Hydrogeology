/**
 * Completion log for a drill hole, ported from the Log_Completion sheet.
 */

/** How the report pages aggregate a phase. Mirrors the backend Category. */
export type CompletionPhaseCategory =
  | "Filling"
  | "Curing"
  | "Standby"
  | "Geophysic"
  | "Operation";

/**
 * One injection rod. The running total down the column is derived from the
 * order of the list, never stored.
 */
export interface LogCompletionRod {
  id: string;
  logCompletionId: string;
  sequence: number;
  length: number;
}

/**
 * One row of the phase log.
 *
 * There is deliberately no end time: on the sheet the "To" column reads
 * `=F(next row)`, so a row ends when the next one begins. Order is therefore
 * load-bearing, and duration is derived rather than stored.
 */
export interface LogCompletionEntry {
  id: string;
  logCompletionId: string;
  sequence: number;

  /** ISO date-time string, or null while the row is still being filled in. */
  fromDateTime: string | null;

  /** Depth of the filling column before this row, from ground. */
  depthBottom: number | null;
  /** Depth of the filling column after this row, from ground. */
  depthTop: number | null;

  phaseId: string | null;

  bags: number | null;

  /**
   * Usually bags multiplied by the phase's kgPerBag, but editable: the sheet
   * has rows that override the multiplier by hand, and part bags happen.
   */
  weightKg: number | null;

  comment: string;
}

export interface LogCompletionModel {
  id: string;
  drillHoleId: string;

  /** ISO date-time string shown in the sheet header. */
  startDateTime: string | null;
  /** Completion of the overall log; not the end of an individual phase row. */
  endDateTime: string | null;

  rods: LogCompletionRod[];
  entries: LogCompletionEntry[];
}

/** A log entry with the values the sheet derives rather than stores. */
export interface DerivedLogCompletionEntry extends LogCompletionEntry {
  /** Start of the following entry, which is where this one ends. */
  toDateTime: string | null;
  /** Hours between from and to, or null when either end is missing. */
  durationHours: number | null;
}

/** A rod with its running total, the sheet's "L Total" column. */
export interface DerivedLogCompletionRod extends LogCompletionRod {
  totalLength: number;
}
