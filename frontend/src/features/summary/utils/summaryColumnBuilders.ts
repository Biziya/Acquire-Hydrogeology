// The column builders the Summary sheet's groups are written in: one
// per kind of cell, plus the repeated block each filling material gets.

import {
  EMPTY,
  formatDate,
  formatNumber,
  formatText,
} from "#shared/utils/format.ts";

import type { SummaryFilling, SummaryRow } from "./summaryRowTypes.ts";
import type { SummaryColumn } from "./summaryColumns.ts";

export const text = (
  key: string,
  label: string,
  read: (row: SummaryRow) => unknown,
): SummaryColumn => ({
  key,
  label,
  align: "left",
  value: (row) => formatText(read(row)),
});

export const number = (
  key: string,
  label: string,
  read: (row: SummaryRow) => number | null,
  decimals = 2,
): SummaryColumn => ({
  key,
  label,
  align: "right",
  value: (row) => formatNumber(read(row), { decimals }),
});

/** A fraction shown as a percentage, as the workbook's "%" columns are. */
export const percent = (
  key: string,
  label: string,
  read: (row: SummaryRow) => number | null,
  decimals = 2,
): SummaryColumn => ({
  key,
  label,
  align: "right",
  value: (row) => {
    const value = read(row);

    return value === null
      ? EMPTY
      : `${formatNumber(value * 100, { decimals })}%`;
  },
});

export const date = (
  key: string,
  label: string,
  read: (row: SummaryRow) => string | null,
): SummaryColumn => ({
  key,
  label,
  align: "left",
  value: (row) => formatDate(read(row)),
});

/**
 * Builds one material's block.
 *
 * Each group shows a different subset, exactly as the workbook does:
 * only gravel and clay name a product, only the cements carry a
 * density, gravel has no curing column and head cement has neither a
 * time nor a curing column.
 */
export function fillingColumns(
  prefix: string,
  read: (row: SummaryRow) => SummaryFilling,
  options: {
    typeLabel?: string;
    thicknessLabel?: string;
    curingLabel?: string;
    hasDensity?: boolean;
    hasTime?: boolean;
  },
): SummaryColumn[] {
  const {
    typeLabel,
    thicknessLabel,
    curingLabel,
    hasDensity = false,
    hasTime = true,
  } = options;

  const columns: SummaryColumn[] = [];

  if (typeLabel) {
    columns.push(text(`${prefix}Type`, typeLabel, (row) => read(row).type));
  }

  columns.push(
    number(
      `${prefix}Theoretical`,
      "Theoretical (kg)",
      (row) => read(row).theoreticalKg,
      0,
    ),
  );

  columns.push(
    number(`${prefix}Caliper`, "Caliper (kg)", (row) => read(row).caliperKg, 0),
    number(`${prefix}Used`, "Used (kg)", (row) => read(row).usedKg, 0),
  );

  if (hasDensity) {
    columns.push(
      number(`${prefix}Density`, "Density", (row) => read(row).density),
    );
  }

  if (thicknessLabel) {
    columns.push(
      number(
        `${prefix}Thickness`,
        thicknessLabel,
        (row) => read(row).thicknessM,
      ),
    );
  }

  if (hasTime) {
    columns.push(
      number(`${prefix}Time`, "Time (h)", (row) => read(row).timeH),
    );
  }

  if (curingLabel) {
    columns.push(
      number(`${prefix}Curing`, curingLabel, (row) => read(row).curingH),
    );
  }

  return columns;
}
