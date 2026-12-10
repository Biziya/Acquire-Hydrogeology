import { EMPTY } from "#shared/utils/format.ts";
import type { SummaryColumn } from "./summaryColumns.ts";
import type { SummaryRow } from "./summaryRowTypes.ts";

/** Indexed by existing SUMMARY_COLUMNS keys; blank criteria are ignored. */
export type SummaryColumnFilters = Record<string, string>;

export function hasSummaryColumnFilters(filters: SummaryColumnFilters): boolean {
  return Object.values(filters).some((filter) => filter.trim() !== "");
}

/**
 * Text/date columns: case-insensitive substring of the *displayed* value.
 * Numeric columns additionally allow >100, >=100, <200, <=200 and 100..200.
 * A standalone '-' finds cells with no recorded value, not actual zeroes.
 * Filtering the same formatter used by the table avoids a separate set of
 * field/rounding rules drifting out of sync with the screen.
 */
export function summaryCellMatches(
  displayed: string,
  search: string,
  numeric: boolean,
): boolean {
  const query = search.trim();
  if (!query) return true;
  if (query === "-") return displayed === EMPTY;
  if (displayed === EMPTY) return false;

  if (numeric) {
    const value = Number(displayed.replace(/,/g, "").replace(/%$/, ""));
    if (Number.isFinite(value)) {
      const comparison = /^(>=|<=|>|<|=)\s*(-?\d+(?:\.\d+)?)$/.exec(query);
      if (comparison) {
        const limit = Number(comparison[2]);
        switch (comparison[1]) {
          case ">=": return value >= limit;
          case "<=": return value <= limit;
          case ">": return value > limit;
          case "<": return value < limit;
          default: return value === limit;
        }
      }
      const range = /^(-?\d+(?:\.\d+)?)\s*\.\.\s*(-?\d+(?:\.\d+)?)$/.exec(query);
      if (range) return value >= Number(range[1]) && value <= Number(range[2]);
      // An ordinary numeric input is exact. Otherwise searching for 0
      // would match every 167.00 simply because it ends in two zeroes.
      const literal = query.replace(/,/g, "").replace(/%$/, "");
      if (/^-?\d+(?:\.\d+)?$/.test(literal)) return value === Number(literal);
    }
  }

  return displayed.toLocaleLowerCase().includes(query.toLocaleLowerCase());
}

/** AND across every active column; a row must match all given criteria. */
export function filterSummaryColumns(
  rows: readonly SummaryRow[],
  columns: readonly SummaryColumn[],
  filters: SummaryColumnFilters,
): SummaryRow[] {
  const active = columns.flatMap((column) => {
    const query = filters[column.key]?.trim();
    return query ? [{ column, query }] : [];
  });
  if (!active.length) return [...rows];
  return rows.filter((row) => active.every(({ column, query }) =>
    summaryCellMatches(column.value(row), query, column.align === "right"),
  ));
}
