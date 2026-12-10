import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { ReactNode } from "react";

import {
  formatBags,
  formatDateTime,
  formatNumber,
} from "#shared/utils/format.ts";
import { Fragment } from "react";
import { groupRowsByPrefix } from "./phaseGrouping.ts";

/*
 * The building blocks of the printed Completion Report: the boxed
 * label-and-value rows, and one filling phase's Time / Expendables /
 * Top depth tables.
 */

export type CompletionPhaseBlock = {
  key: string;
  /** "Үе шат 1 - Phase 1" */
  heading: string;
  /** "ХАЙРГА / GRAVEL" */
  subheading: string;

  /**
   * The workbook's own fills, resolved from its theme and tint rather
   * than eyeballed: accent2 for gravel, accent6 for clay, lt2 for
   * cement, accent1 for gel cement, each with its 0.8 tint for the
   * body.
   */
  headerFill: string;
  bodyFill: string;

  fromDateTime: string | null;
  toDateTime: string | null;
  durationHours: number | null;

  bags: number | null;
  weightKg: number | null;

  targetTopM: number | null;
  manualTopM: number | null;
  /** Null where the sheet prints "/" — gel cement is not logged. */
  loggingTopM: number | null;
  hasLogging: boolean;
};

export type HoursRow = { label: string; hours: number | null };

/**
 * Hour rows, with a repeated category hoisted into a heading.
 *
 * The phase names carry their own category - "Logging Phase 1",
 * "Logging Phase 2" - so printed one per line the report repeated it
 * on every row. The heading is indented-under rather than a separate
 * box so the column stays the same width.
 */
function GroupedRows({ rows }: { rows: HoursRow[] }) {
  return (
    <>
      {groupRowsByPrefix(rows).map((group, index) => (
        <Fragment key={`${group.prefix ?? ""}-${index}`}>
          {group.prefix !== null && (
            <Row label={group.prefix} value="" />
          )}

          {group.rows.map((row) => (
            <Row
              key={row.label}
              label={group.prefix === null ? row.label : `   ${row.label}`}
              value={hours(row.hours)}
            />
          ))}
        </Fragment>
      ))}
    </>
  );
}

function Box({ children }: { children: ReactNode }) {
  return <div className="border border-black">{children}</div>;
}

function Row({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: ReactNode;
  bold?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between border-b border-black px-1 py-[2px] text-[9px] last:border-b-0 ${
        bold ? "font-bold" : ""
      }`}
    >
      <span className="pr-2">{label}</span>
      <span className="tabular">{value}</span>
    </div>
  );
}

function hours(value: number | null) {
  return formatNumber(value, { decimals: 2 });
}

/** One filling phase: its heading band, then its time, expendables and top-depth tables. */
export function CompletionPhaseSection({
  phase,
}: {
  phase: CompletionPhaseBlock;
}) {
  const { t } = useTranslation();
  return (
            <div className="border border-black">
              {/* The phase's own colour, as the sheet has it. */}
              <div
                className="border-b border-black px-1 py-[2px]"
                style={{ background: phase.headerFill }}
              >
                <p className="text-[9px] font-bold leading-tight">
                  {phase.heading}
                </p>
                <p className="text-[10px] font-bold leading-tight">
                  {phase.subheading}
                </p>
              </div>

              <div
                className="space-y-[2px] p-[3px]"
                style={{ background: phase.bodyFill }}
              >
              <div className="flex gap-2">
                {/* Time */}
                <div className="flex-1">
                  <Box>
                    <div className="border-b border-black bg-neutral-100 px-1 py-[2px] text-[9px] font-bold">
                      {t("sheet.time")}
                    </div>

                    <table className="w-full border-collapse text-[8px]">
                      <tbody>
                        <tr>
                          <td className="border-r border-black px-1 text-center font-bold">
                            {t("sheet.from")}
                          </td>
                          <td className="border-r border-black px-1 text-center font-bold">
                            {t("sheet.to")}
                          </td>
                          <td className="px-1 text-center font-bold">
                            {t("sheet.durationHours")}
                          </td>
                        </tr>
                        <tr className="border-t border-black">
                          <td className="border-r border-black px-1 py-[2px] text-center tabular">
                            {formatDateTime(phase.fromDateTime)}
                          </td>
                          <td className="border-r border-black px-1 py-[2px] text-center tabular">
                            {formatDateTime(phase.toDateTime)}
                          </td>
                          <td className="px-1 py-[2px] text-center tabular">
                            {hours(phase.durationHours)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </Box>
                </div>

                {/* Expendables */}
                <div className="w-[130px]">
                  <Box>
                    <div className="border-b border-black bg-neutral-100 px-1 py-[2px] text-[9px] font-bold">
                      {t("sheet.expendables")}
                    </div>

                    <Row label={t("sheet.bags")} value={formatBags(phase.bags)} />
                    <Row
                      label={t("sheet.weight") + " (kg)"}
                      value={formatNumber(phase.weightKg, { decimals: 2 })}
                    />
                  </Box>
                </div>
              </div>

              {/* Top depth */}
              <div>
                <Box>
                  <div className="border-b border-black bg-neutral-100 px-1 py-[2px] text-[9px] font-bold">
                    {t("sheet.topDepth")}
                  </div>

                  <table className="w-full border-collapse text-[8px]">
                    <tbody>
                      <tr>
                        <td className="border-r border-black px-1 text-center font-bold">
                          {t("sheet.target")}
                        </td>
                        <td className="border-r border-black px-1 text-center font-bold">
                          {t("sheet.manual")}
                        </td>
                        <td className="px-1 text-center font-bold">{t("sheet.logging")}</td>
                      </tr>
                      <tr className="border-t border-black">
                        <td className="border-r border-black px-1 py-[2px] text-center tabular">
                          {formatNumber(phase.targetTopM, { decimals: 2 })}
                        </td>
                        <td className="border-r border-black px-1 py-[2px] text-center tabular">
                          {formatNumber(phase.manualTopM, { decimals: 2 })}
                        </td>
                        <td className="px-1 py-[2px] text-center tabular">
                          {/*
                            The sheet prints a slash for gel cement: it
                            is not picked out by the logging run, so
                            there is no value rather than a missing one.
                          */}
                          {phase.hasLogging
                            ? formatNumber(phase.loggingTopM, { decimals: 2 })
                            : "/"}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </Box>
              </div>
              </div>
            </div>
  );
}

/** The right-hand column: screen position, standby and geophysics. */
export function CompletionReportSidePanels({
  data,
}: {
  data: {
    topScreenInstructionM: number | null;
    bottomScreenInstructionM: number | null;
    topScreenRealisedM: number | null;
    bottomScreenRealisedM: number | null;

    totalStandbyHours: number | null;
    totalOtherStandbyHours: number | null;
    standbyRows: HoursRow[];

    totalGeophysicHours: number | null;
    geophysicRows: HoursRow[];
  };
}) {
  const { t } = useTranslation();
  return (
        <div className="flex-1 space-y-3">
          <div>
            <p className="mb-[2px] text-[10px] font-bold">{t("report.screenPosition")}</p>
            <Box>
              <Row
                label={t("report.topScreenInstruction")}
                value={formatNumber(data.topScreenInstructionM, {
                  decimals: 2,
                })}
              />
              <Row
                label={t("report.bottomScreenInstruction")}
                value={formatNumber(data.bottomScreenInstructionM, {
                  decimals: 2,
                })}
              />
              <Row
                label={t("report.topScreenLogged")}
                value={formatNumber(data.topScreenRealisedM, { decimals: 2 })}
              />
              <Row
                label={t("report.bottomScreenLogged")}
                value={formatNumber(data.bottomScreenRealisedM, {
                  decimals: 2,
                })}
              />
            </Box>
          </div>

          <div>
            <p className="mb-[2px] text-[10px] font-bold">{t("report.standbyH")}</p>
            <Box>
              <Row
                label={t("report.totalStandby")}
                value={hours(data.totalStandbyHours)}
                bold
              />
              <Row
                label={t("report.otherStandby")}
                value={hours(data.totalOtherStandbyHours)}
              />

              <GroupedRows rows={data.standbyRows} />
            </Box>
          </div>

          <div>
            <p className="mb-[2px] text-[10px] font-bold">{t("report.geophysicsH")}</p>
            <Box>
              <Row
                label={t("report.totalGeophysics")}
                value={hours(data.totalGeophysicHours)}
                bold
              />

              <GroupedRows rows={data.geophysicRows} />
            </Box>
          </div>
        </div>
  );
}
