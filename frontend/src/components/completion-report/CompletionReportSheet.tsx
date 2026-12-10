import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { ReactNode, RefObject } from "react";

import { InstructionHeader } from "#shared/ui/InstructionHeader.tsx";
import { CompletionReportTopInfo } from "./CompletionReportTopInfo";
import type { InstructionHeaderModel } from "#shared/types/common.types.ts";

import {
  formatBags,
  formatDateTime,
  formatNumber,
} from "#shared/utils/format.ts";
import { Fragment } from "react";
import { groupRowsByPrefix } from "../../utils/phaseGrouping.ts";

/**
 * The Completion Report as the masterfile prints it: one A4 page.
 *
 * Follows Completion_Report's grid — four filling phases down the left,
 * screen position, standby and geophysic stacked down the right. The
 * screen page is a scrolling analysis; this is the one that gets
 * signed, so it keeps the workbook's heading positions and its two
 * columns rather than reflowing.
 *
 * 794 x 1123 px is A4 at 96 dpi, matching the instruction sheets.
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


export type CompletionReportSheetData = {
  /** Feeds the shared top band: project, coordinates, hole, contractor. */
  header: InstructionHeaderModel;

  hydrogeologist: string;
  supervisor: string;

  headCementKg: number | null;
  startDateTime: string | null;
  endDateTime: string | null;

  phases: CompletionPhaseBlock[];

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

export function CompletionReportSheet({
  data,
  printRef,
}: {
  data: CompletionReportSheetData;
  printRef?: RefObject<HTMLDivElement | null>;
}) {
  const { t } = useTranslation();
  return (
    <div
      ref={printRef}
      className="print-exact relative mx-auto h-[1123px] w-[794px] overflow-hidden bg-white text-black"
    >
      {/*
        The same two header bands the instruction sheets carry, so the
        two documents line up when printed together.

        Band 1 is reused unchanged. Band 2 keeps the geometry but swaps
        the contents: the report has no rig and no casing, so those
        boxes carry the head cement figure and the times instead.
      */}
      <InstructionHeader data={data.header} />

      <CompletionReportTopInfo
        headCementKg={data.headCementKg}
        startDateTime={data.startDateTime}
        endDateTime={data.endDateTime}
        hydrogeologist={data.hydrogeologist}
        supervisor={data.supervisor}
      />

      {/* Two columns ------------------------------------------------ */}
      <div className="absolute left-[8px] right-[8px] top-[202px] flex gap-4">
        {/* Filling phases ------------------------------------------ */}
        {/*
          Wider than it was: the phase blocks carry three sub-tables
          each and were cramped at 400px, while the right-hand panels
          are only label-and-value rows and give the space up easily.
        */}
        <div className="w-[470px] space-y-2">
          {data.phases.map((phase) => (
            <div key={phase.key} className="border border-black">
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
          ))}
        </div>

        {/* Right-hand panels --------------------------------------- */}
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
      </div>

      <p className="absolute bottom-[12px] right-6 text-[8px]">
        <LocalizedText messageKey="ui.badrakhEnergy2026" /></p>
    </div>
  );
}
