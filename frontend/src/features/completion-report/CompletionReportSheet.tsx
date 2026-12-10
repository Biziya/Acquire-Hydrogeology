import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import type { RefObject } from "react";

import { InstructionHeader } from "#shared/ui/InstructionHeader.tsx";
import { CompletionReportTopInfo } from "./CompletionReportTopInfo";
import type { InstructionHeaderModel } from "#shared/types/common.types.ts";

import {
  CompletionPhaseSection,
  CompletionReportSidePanels,
  type CompletionPhaseBlock,
  type HoursRow,
} from "./CompletionReportSheetSections";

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

export function CompletionReportSheet({
  data,
  printRef,
}: {
  data: CompletionReportSheetData;
  printRef?: RefObject<HTMLDivElement | null>;
}) {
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
            <CompletionPhaseSection key={phase.key} phase={phase} />
          ))}
        </div>

        {/* Right-hand panels --------------------------------------- */}
        <CompletionReportSidePanels data={data} />
      </div>

      <p className="absolute bottom-[12px] right-6 text-[8px]">
        <LocalizedText messageKey="ui.badrakhEnergy2026" /></p>
    </div>
  );
}
