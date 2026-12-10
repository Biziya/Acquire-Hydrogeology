import type { DerivedLogCompletionEntry } from "../types/logCompletion.types";

/**
 * The header dates follow the visible log table, not independently edited
 * values: earliest From and latest *available* derived To.
 *
 * To is the next row's From; the final row has no To in the current model.
 * Never invent an end date for that row.
 */
export function logCompletionBounds(entries: DerivedLogCompletionEntry[]): {
  startDateTime: string | null;
  endDateTime: string | null;
} {
  function extreme(values: (string | null)[], direction: "min" | "max") {
    const valid = values
      .filter(
        (value): value is string =>
          value !== null && Number.isFinite(Date.parse(value)),
      )
      .sort((a, b) => Date.parse(a) - Date.parse(b));
    return (direction === "min" ? valid[0] : valid[valid.length - 1]) ?? null;
  }

  return {
    startDateTime: extreme(
      entries.map((entry) => entry.fromDateTime),
      "min",
    ),
    endDateTime: extreme(
      entries.map((entry) => entry.toDateTime),
      "max",
    ),
  };
}
