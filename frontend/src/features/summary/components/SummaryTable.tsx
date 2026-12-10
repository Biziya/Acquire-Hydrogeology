import { useMemo } from "react";

import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { EMPTY } from "#shared/utils/format.ts";

import { SUMMARY_COLUMNS, SUMMARY_GROUPS } from "../utils/summaryColumns";
import type { SummaryRow } from "../utils/summaryRowTypes";

/** Alternating tints so a group of columns reads as one block. */
const GROUP_TINTS = ["bg-[var(--color-sheet-sunken)]", "bg-white"] as const;

type SummaryTableProps = {
  rows: SummaryRow[];
  applyHole: (wellId: string) => Promise<void>;
};

/** The workbook-shaped table: grouped headers, one row per well. */
export function SummaryTable({ rows, applyHole }: SummaryTableProps) {
  const { t } = useTranslation();

  const groupHeaders = useMemo(
    () =>
      SUMMARY_GROUPS.map((group, index) => ({
        label: group.label,
        span: group.columns.length,
        tint: GROUP_TINTS[index % GROUP_TINTS.length],
      })),
    [],
  );

  /** The tint each flattened column inherits from its group. */
  const columnTints = useMemo(
    () =>
      SUMMARY_GROUPS.flatMap((group, index) =>
        group.columns.map(() => GROUP_TINTS[index % GROUP_TINTS.length]),
      ),
    [],
  );

  return (
    <div className="overflow-auto rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] print:overflow-visible print:rounded-none print:border-0">
      <table className="border-collapse text-[11px] tabular">
        <thead>
          {/* Group row, mirroring the workbook's merged headers. */}
          <tr>
            {groupHeaders.map((group) => (
              <th
                key={group.label}
                colSpan={group.span}
                className={`
                  sticky top-0 z-20 whitespace-nowrap
                  border border-[var(--color-rule)]
                  px-2 py-1.5 text-center text-[11px] font-bold
                  text-[var(--color-ink)]
                  ${group.tint}
                `}
              >
                {group.label}
              </th>
            ))}
          </tr>

          <tr>
            {SUMMARY_COLUMNS.map((column, index) => (
              <th
                key={column.key}
                className={`
                  sticky top-[29px] z-20 whitespace-nowrap
                  border border-[var(--color-rule)]
                  px-2 py-1.5 text-[10px] font-semibold
                  text-[var(--color-ink-muted)]
                  ${column.align === "right" ? "text-right" : "text-left"}
                  ${columnTints[index]}
                `}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => {
            /*
             * A hole whose only record is its identity reads as a
             * well where nothing has happened, which is usually
             * true and worth showing quietly rather than loudly.
             */
            const hasAnySheet = Object.values(row.present).some(Boolean);

            return (
              <tr
                key={row.wellId}
                className={`
                  hover:bg-[var(--color-accent-soft)]
                  ${hasAnySheet ? "" : "text-[var(--color-ink-faint)]"}
                `}
              >
                {SUMMARY_COLUMNS.map((column, index) => {
                  const value = column.value(row);

                  return (
                    <td
                      key={column.key}
                      className={`
                        whitespace-nowrap border border-[var(--color-rule)]
                        px-2 py-1
                        ${column.align === "right" ? "text-right" : "text-left"}
                        ${value === EMPTY ? "text-[var(--color-ink-faint)]" : ""}
                        ${column.key === "wellId" ? "font-semibold text-[var(--color-ink)]" : ""}
                        ${columnTints[index]}
                      `}
                    >
                      {column.key === "wellId" && value !== EMPTY ? (
                        /*
                          A button, not a link: applying a hole is
                          a fetch and a store write, and the route
                          it ends at carries no hole id of its own.
                        */
                        <button
                          type="button"
                          onClick={() => void applyHole(row.wellId)}
                          title={t("dynamic.summaryOpenWell", { wellId: row.wellId })}
                          className="
                            text-left underline underline-offset-2
                            hover:text-[var(--color-accent)]
                            print:no-underline
                          "
                        >
                          {value}
                        </button>
                      ) : (
                        value
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
