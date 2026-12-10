import type { ReactNode, RefObject } from "react";

import { InstructionHeader } from "#shared/ui/InstructionHeader.tsx";
import { FinalReportTopInfo } from "./FinalReportTopInfo";
import { FinalReportZoneTable } from "./FinalReportZoneTable";
import type {
  CasingEquipment,
  InstructionHeaderModel,
} from "#shared/types/common.types.ts";
import type { TubingInterval } from "#features/tubing-instruction/types.ts";
import type { CompletionInstructionDiagramState } from "#features/completion-instruction/types.ts";

import { CompletionInstructionDiagram } from "#features/completion-instruction/components/CompletionInstructionDiagram.tsx";

import { formatNumber, formatText, formatDate } from "#shared/utils/format.ts";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { finalReportText } from "./finalReportText.ts";

/**
 * The Final Report as the masterfile prints it: one A4 page.
 *
 * Laid out from Final_Report's own grid rather than from the screen
 * page, because the two are different documents. The screen version is
 * a scrolling analysis; this is the sheet that gets signed, so it keeps
 * the workbook's zone numbering (- 5 - at the head down to - 1 - at the
 * foot), its two Theoretical and Realised columns, and its signature
 * block.
 *
 * 794 x 1123 px is A4 at 96 dpi, matching the instruction sheets.
 */

/** The fixed-height print region is divided into non-overlapping zone slots. */

export type FinalReportZone = {
  key: string;
  /** "- 5 -" through "- 1 -", numbered from the bottom of the hole up. */
  marker: string;
  labelMn: string;
  labelEn: string;
  supplier: string;

  /**
   * The workbook's own fills, resolved from its theme and tint.
   * Final_Report colours the marker cell at full strength and the row
   * band behind it with the light version, which is how a row is tied
   * to its band in the cross-section beside it.
   */
  markerFill: string;
  rowFill: string;

  topM: number | null;
  bottomM: number | null;
  thicknessM: number | null;

  theoreticalVolumeLitres: number | null;
  theoreticalWeightKg: number | null;

  caliperVolumeLitres: number | null;
  caliperWeightKg: number | null;

  realisedVolumeLitres: number | null;
  realisedWeightKg: number | null;

  bulkDensity: number | null;
};

export type FinalReportSheetData = {
  /** Feeds the shared top band: project, coordinates, hole, contractor. */
  header: InstructionHeaderModel;

  drilledMm: number | null;
  drilledLitresPerMetre: number | null;
  upperCasingOdMm: number | null;
  upperCasingLitresPerMetre: number | null;
  lowerCasingOdMm: number | null;
  lowerCasingLitresPerMetre: number | null;
  hasCrossover: boolean;

  /** The three summary totals across the head of the sheet. */
  cementProjectKg: number | null;
  cementRealisedKg: number | null;
  clayProjectKg: number | null;
  clayRealisedKg: number | null;
  gravelProjectKg: number | null;
  gravelRealisedKg: number | null;

  gravelSize: string;
  finalDepthM: number | null;

  zones: FinalReportZone[];

  /*
   * The cross-section's inputs. The Final Report uses the same drawing
   * as the Completion Instruction rather than a second one of its own:
   * it is the same well, and two diagrams of one hole would eventually
   * disagree about where the screen sits.
   */
  diagramState: CompletionInstructionDiagramState;
  tubingIntervals: TubingInterval[];
  casingEquipments: CasingEquipment[];
  depthToY: (depth: number) => number;

  date: string;
  hydrogeologist: string;
  supervisor: string;
  /** Realised WellCAD screen depth */
  realisedScreen?: { topM: number | null; bottomM: number | null };

};

function Cell({
  children,
  bold = false,
  align = "left",
}: {
  children?: ReactNode;
  bold?: boolean;
  align?: "left" | "right" | "center";
}) {
  return (
    <td
      className={`border border-black px-1 py-[2px] text-[9px] ${
        bold ? "font-bold" : ""
      } ${align === "right" ? "text-right tabular" : ""} ${
        align === "center" ? "text-center" : ""
      }`}
    >
      {children}
    </td>
  );
}

export function FinalReportSheet({
  data,
  printRef,
}: {
  data: FinalReportSheetData;
  printRef?: RefObject<HTMLDivElement | null>;
}) {
  const { locale } = useTranslation();
  const words = finalReportText(locale);
  return (
    <div
      ref={printRef}
      className="print-exact relative mx-auto h-[1123px] w-[794px] overflow-hidden bg-white text-black"
    >
      {/*
        The same two header bands the instruction sheets and the
        Completion Report carry, so all four line up when printed
        together. Band 1 is reused unchanged; band 2 holds the diameter
        table the workbook keeps at R7:T9.
      */}
      <InstructionHeader data={data.header} locale={locale} />

      <FinalReportTopInfo
        finalDepthM={data.finalDepthM}
        drilledMm={data.drilledMm}
        drilledLitresPerMetre={data.drilledLitresPerMetre}
        upperCasingOdMm={data.upperCasingOdMm}
        upperCasingLitresPerMetre={data.upperCasingLitresPerMetre}
        lowerCasingOdMm={data.lowerCasingOdMm}
        lowerCasingLitresPerMetre={data.lowerCasingLitresPerMetre}
        hasCrossover={data.hasCrossover}
      />

      {/* Project / realised totals ---------------------------------- */}
      <div className="absolute left-[8px] top-[202px]">
        <table className="border-collapse">
          <tbody>
            <tr>
              <Cell />
              <Cell bold align="center">
                {words.cement}
              </Cell>
              <Cell bold align="center">
                {words.clay}
              </Cell>
              <Cell bold align="center">
                {words.gravel}
              </Cell>
            </tr>
            <tr>
              <Cell bold>{words.project}</Cell>
              <Cell align="right">
                {formatNumber(data.cementProjectKg, { decimals: 2 })}
              </Cell>
              <Cell align="right">
                {formatNumber(data.clayProjectKg, { decimals: 2 })}
              </Cell>
              <Cell align="right">
                {formatNumber(data.gravelProjectKg, { decimals: 2 })}
              </Cell>
            </tr>
            <tr>
              <Cell bold>{words.realised}</Cell>
              <Cell align="right">
                {formatNumber(data.cementRealisedKg, { decimals: 2 })}
              </Cell>
              <Cell align="right">
                {formatNumber(data.clayRealisedKg, { decimals: 2 })}
              </Cell>
              <Cell align="right">
                {formatNumber(data.gravelRealisedKg, { decimals: 2 })}
              </Cell>
            </tr>
          </tbody>
        </table>
      </div>

      {/*
        The cross-section, drawn by the Completion Instruction's own
        diagram component.

        The workbook draws this in cell fills between the zone labels
        and the measurement tables. Reusing the instruction's drawing
        rather than a second implementation means the two sheets cannot
        disagree about where the screen or the materials sit.

        Its viewBox is 390 x 900, so it scales to whatever width it is
        given - 300px here, which keeps the labels legible.
      */}
      {/*
        Raised to sit just under the totals, which end at 266. The
        diagram is the tallest thing on the sheet, so the sooner it
        starts the more of the page it can use.
      */}
      {/*
        An explicit height, not just a width.

        The diagram's svg is `h-full w-full`, so with a container of
        auto height `h-full` is indeterminate and it drew at its natural
        390px viewBox width - spilling past the box and printing its
        Start and End callouts over the zone tables. Given both
        dimensions it scales to fit (preserveAspectRatio defaults to
        meet) and stays inside.
      */}
      <div className="absolute left-[8px] top-[272px] h-[692px] w-[300px]">
        <CompletionInstructionDiagram
          diagram={data.diagramState}
          tubingIntervals={data.tubingIntervals}
          casingEquipments={data.casingEquipments}
          depthToY={data.depthToY}
          realisedScreen={data.realisedScreen}
        />
      </div>

      {/*
        Gravel size, beside the project and realised totals.

        It used to float at top-[840px] over the cross-section, along
        with a Final depth row that header band 2 already carries.
      */}
      <div className="absolute left-[330px] top-[202px]">
        <table className="border-collapse">
          <tbody>
            <tr>
              <Cell bold>{words.gravelSize}</Cell>
              <Cell align="center">{formatText(data.gravelSize)}</Cell>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Content-height stacking keeps adjacent tables close without overlap.
          Unlike equal grid tracks, free space remains BELOW the last table. */}
      <div className="absolute left-[366px] right-[10px] top-[372px] max-h-[692px] overflow-hidden">
        <div className="flex w-full min-w-0 flex-col gap-[10px]">
          {data.zones.map((zone) => (
            <FinalReportZoneTable
              key={zone.key}
              zone={zone}
              zoneKey={zone.key}
              compact={data.zones.length > 5}
            />
          ))}
        </div>
      </div>

      {/* Signatures ------------------------------------------------- */}
      <div className="absolute bottom-[40px] right-6 grid h-[76px] w-[420px] grid-cols-3 border-2 border-black text-[10px] font-bold">
        {[
          { label: words.date, value: formatDate(data.date) },
          {
            label: words.hydrogeologist,
            value: formatText(data.hydrogeologist),
          },
          {
            label: words.supervisor,
            value: formatText(data.supervisor),
          },
        ].map((cell, index) => (
          <div
            key={index}
            className={`grid grid-rows-2 ${index < 2 ? "border-r border-black" : ""}`}
          >
            <div className="flex items-center justify-center border-b border-black text-center leading-tight">
              {cell.label}
            </div>
            <div className="flex items-center justify-center text-center leading-tight">
              {cell.value}
            </div>
          </div>
        ))}
      </div>

      <p className="absolute bottom-[12px] right-6 text-[8px]">
        BADRAKH Energy 2026
      </p>
    </div>
  );
}
