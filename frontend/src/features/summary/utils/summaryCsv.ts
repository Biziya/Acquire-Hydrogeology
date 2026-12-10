// The Summary sheet as a CSV download, read from the same column list
// as the table so the two cannot disagree.

import { EMPTY } from "#shared/utils/format.ts";

import type { SummaryRow } from "./summaryRowTypes.ts";
import { SUMMARY_COLUMNS, SUMMARY_GROUPS } from "./summaryColumns.ts";

/**
 * Quotes a field for CSV. Anything carrying a comma, a quote or a line
 * break is wrapped and its quotes doubled, which is what Excel reads.
 */
export function escapeCsvField(value: string): string {
  if (!/[",\n\r]/.test(value)) return value;

  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * The sheet as CSV, with the workbook's two header rows.
 *
 * The first row repeats each group's name over its own first column and
 * leaves the rest blank, which is how the merged cells read when the
 * workbook itself is exported.
 *
 * A blank cell is written as an empty field rather than as the dash the
 * screen shows, so the file arrives in Excel as an empty cell and not
 * as text that breaks every formula pointed at it.
 */
export function toSummaryCsv(rows: SummaryRow[]): string {
  const groupRow = SUMMARY_GROUPS.flatMap((group) =>
    group.columns.map((_, index) => (index === 0 ? group.label : "")),
  );

  const headerRow = SUMMARY_COLUMNS.map((column) => column.label);

  const bodyRows = rows.map((row) =>
    SUMMARY_COLUMNS.map((column) => {
      const value = column.value(row);

      return value === EMPTY ? "" : value;
    }),
  );

  return [groupRow, headerRow, ...bodyRows]
    .map((cells) => cells.map(escapeCsvField).join(","))
    .join("\n");
}
