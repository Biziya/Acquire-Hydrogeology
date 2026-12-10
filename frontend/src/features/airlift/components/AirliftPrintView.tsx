import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { AIRLIFT_FLOW_LABELS } from "../utils/airliftFlowLabels";
import type { RefObject } from "react";

import {
  calculateStepVolumeL,
  formatAirliftNumber,
  resolveEndTime,
} from "../utils/airliftCalculations";
import { depth, formatSheetDate, text } from "../utils/airliftPrintFormat";
import { AirliftWellSchematic } from "./AirliftWellSchematic";

import type {
  AirliftHeader,
  AirliftReception,
  AirliftStep,
  AirliftTotals,
} from "../types";

type Props = {
  printRef: RefObject<HTMLDivElement | null>;
  header: AirliftHeader;
  steps: AirliftStep[];
  reception: AirliftReception;
  totals: AirliftTotals;
};

export function AirliftPrintView({
  printRef,
  header,
  steps,
  reception,
  totals,
}: Props) {
  const { locale } = useTranslation();
  const cell = "border border-black px-1 py-[1px] align-middle";
  const head = `${cell} bg-slate-100 text-center font-bold`;

  return (
    <div
      ref={printRef}
      className="airlift-print-sheet w-[1040px] bg-white px-5 py-4 text-[9px] leading-tight text-black"
    >
      <style>{`@media print {
        @page { size: A4 landscape; margin: 9mm; }
        .airlift-print-sheet { break-inside: auto; }
        .airlift-print-sheet table { break-inside: auto; }
        .airlift-print-sheet tr { break-inside: avoid; }
        .airlift-print-sheet thead { display: table-header-group; }
        .airlift-print-sheet svg { break-inside: avoid; }
        .airlift-print-sheet { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }`}</style>
      {/* Title and date */}
      <table className="w-full border-collapse">
        <tbody>
          <tr>
            <td
              rowSpan={2}
              className="border border-black px-2 py-3 text-center text-[16px] font-bold tracking-wide"
            >
              <LocalizedText messageKey="ui.wellDEVELOPMENTSUPERVISION" /></td>
            <td className={`${head} w-[110px]`}><LocalizedText messageKey="sheet.date" /></td>
          </tr>
          <tr>
            <td className={`${cell} text-center`}>
              {formatSheetDate(header.date)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Schematic, well id, pipes, columns */}
      <div className="mt-2 flex gap-3">
        <div className="w-[300px] shrink-0">
          <AirliftWellSchematic header={header} />
        </div>

        <div className="flex-1">
          <table className="w-full border-collapse">
            <tbody>
              <tr>
                <td className={`${head} w-[110px]`}><LocalizedText messageKey="ui.wellID" /></td>
                <td className={`${cell} text-center font-bold`}>
                  {text(header.wellId)}
                </td>
              </tr>
            </tbody>
          </table>

          <table className="mt-3 w-full border-collapse">
            <tbody>
              <tr>
                <td className={`${head} w-[110px]`}><LocalizedText messageKey="ui.pipes" /></td>
                <td className={head}><LocalizedText messageKey="ui.typePVCSS2" /></td>
                <td className={`${head} w-[110px]`}><LocalizedText messageKey="ui.insideMm" /></td>
              </tr>

              {(["casing", "screen"] as const).map((role) => (
                <tr key={role}>
                  <td className={`${cell} font-bold capitalize`}>{role}</td>
                  <td className={`${cell} text-center`}>
                    {text(header[role].type)}
                  </td>
                  <td className={`${cell} text-center`}>
                    {text(header[role].insideDiameterMm)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="mt-3 w-full border-collapse">
            <tbody>
              <tr>
                <td className={`${head} w-[120px]`}><LocalizedText messageKey="ui.columns" /></td>
                <td className={head}><LocalizedText messageKey="ui.type" /></td>
                <td className={`${head} w-[70px]`}><LocalizedText messageKey="ui.mm" /></td>
                <td className={`${head} w-[80px]`}><LocalizedText messageKey="ui.depthM" /></td>
              </tr>

              {(
                [
                  { key: "air", label: "Air column", column: header.airColumn },
                  ...(header.airliftTypeId === "SINGLE"
                    ? []
                    : [{
                        key: "water" as const,
                        label: "Water column",
                        column: header.waterColumn,
                      }]),
                ] as const
              ).map(({ key, label, column }) => (
                <tr key={key}>
                  <td className={`${cell} font-bold`}>
                    <span className="mr-1">{column.isUsed ? "◙" : "☐"}</span>
                    {label}
                  </td>
                  <td className={`${cell} text-center`}>{text(column.type)}</td>
                  <td className={`${cell} text-center`}>
                    {text(column.diameterMm)}
                  </td>
                  <td className={`${cell} text-center`}>
                    {text(column.depthM)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="mt-3 w-full border-collapse">
            <tbody>
              <tr>
                <td className={`${cell} font-bold`}>
                  Type of compresor: {text(header.compressorType)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Development steps */}
      <table className="mt-3 w-full border-collapse">
        <tbody>
          <tr>
            <td className={head} rowSpan={2} />
            <td className={head} colSpan={2}>
              <LocalizedText messageKey="ui.hour" /></td>
            <td className={head} rowSpan={2}>
              <LocalizedText messageKey="ui.pressure" /></td>
            <td className={head} colSpan={4}>
              <LocalizedText messageKey="ui.flowrate" /></td>
            <td className={head} rowSpan={2}>pH</td>
            <td className={head} rowSpan={2}>EC (mS/cm)</td>
            <td className={head} rowSpan={2}>Temperature (°C)</td>
            <td className={head} rowSpan={2}>
              <LocalizedText messageKey="ui.qualityOfWater" /></td>
            <td className={head} rowSpan={2}>
              <LocalizedText messageKey="ui.nSample" /></td>
            <td className={head} rowSpan={2}>
              <LocalizedText messageKey="ui.observations" /></td>
          </tr>
          <tr>
            <td className={`${head} w-[46px]`}><LocalizedText messageKey="sheet.from" /></td>
            <td className={`${head} w-[46px]`}><LocalizedText messageKey="sheet.to" /></td>
            <td className={`${head} w-[62px]`}><LocalizedText messageKey="ui.volumeL" /></td>
            <td className={`${head} w-[52px]`}><LocalizedText messageKey="ui.timeMin" /></td>
            <td className={`${head} w-[60px]`}>{AIRLIFT_FLOW_LABELS[locale].water}</td>
            <td className={`${head} w-[60px]`}>{AIRLIFT_FLOW_LABELS[locale].air}</td>
          </tr>

          {steps.map((step, index) => {
            const volume = calculateStepVolumeL(step);

            return (
              <tr key={step.id}>
                <td className={`${cell} w-[60px] font-bold`}>{step.label}</td>
                <td className={`${cell} text-center`}>{text(step.fromTime)}</td>
                <td className={`${cell} text-center`}>
                  {resolveEndTime(steps, index)}
                </td>
                <td className={`${cell} text-center`}>
                  {text(step.pressureBar)}
                </td>
                <td className={`${cell} text-right`}>
                  {volume === null ? "" : formatAirliftNumber(volume, 0)}
                </td>
                <td className={`${cell} text-center`}>
                  {text(step.timeMinutes)}
                </td>
                <td className={`${cell} text-center`}>
                  {text(step.flowRateM3h)}
                </td>
                <td className={`${cell} text-center`}>
                  {text(step.airFlowRateM3h)}
                </td>
                <td className={`${cell} text-center`}>{text(step.ph)}</td>
                <td className={`${cell} text-center`}>{text(step.ecMsCm)}</td>
                <td className={`${cell} text-center`}>{text(step.temperatureC)}</td>
                <td className={cell}>{text(step.waterQuality)}</td>
                <td className={`${cell} text-center`}>
                  {text(step.sampleNumber)}
                </td>
                <td className={cell}>{text(step.observation)}</td>
              </tr>
            );
          })}

          <tr>
            <td className={`${cell} bg-slate-100 font-bold`}>TOTAL</td>
            <td className={cell} colSpan={3} />
            <td className={`${cell} bg-slate-100 text-right font-bold`}>
              {formatAirliftNumber(totals.totalVolumeL, 0)}
            </td>
            <td className={`${cell} bg-slate-100 text-center font-bold`}>
              {formatAirliftNumber(totals.totalTimeMinutes, 0)}
            </td>
            <td className={cell} colSpan={8} />
          </tr>

          <tr>
            <td className={cell} colSpan={5} />
            <td className={`${cell} text-center font-bold`}>
              {formatAirliftNumber(totals.totalTimeHours, 2)}
            </td>
            <td className={cell} colSpan={8}>
              <LocalizedText messageKey="ui.hours" /></td>
          </tr>
        </tbody>
      </table>

      {/* Reception and validation */}
      <table className="mt-3 w-full border-collapse">
        <tbody>
          <tr>
            <td className={head} colSpan={4}>
              <LocalizedText messageKey="ui.receptionParameters" /></td>
            <td className={head} colSpan={3}>
              <LocalizedText messageKey="ui.validation" /></td>
          </tr>
          <tr>
            <td className={head}><LocalizedText messageKey="ui.finalDepth" /></td>
            <td className={head}><LocalizedText messageKey="ui.receptionFlowrate" /></td>
            <td className={head}><LocalizedText messageKey="ui.qualityOfWater" /></td>
            <td className={head}><LocalizedText messageKey="ui.sprAfterDevelopment" /></td>
            <td className={head}><LocalizedText messageKey="ui.supervisore" /></td>
            <td className={head}><LocalizedText messageKey="ui.compressorOperator" /></td>
            <td className={head}><LocalizedText messageKey="sheet.hydrogeologist" /></td>
          </tr>
          <tr>
            <td className={`${cell} h-8 text-center`}>
              {depth(reception.finalDepthM)}
            </td>
            <td className={`${cell} text-center`}>
              {text(reception.receptionFlowRateM3h)}
            </td>
            <td className={`${cell} text-center`}>
              {text(reception.waterQuality)}
            </td>
            <td className={`${cell} text-center`}>
              {formatSheetDate(reception.sprAfterDevelopment)}
            </td>
            <td className={`${cell} text-center`}>{text(reception.supervisor)}</td>
            <td className={`${cell} text-center`}>
              {text(reception.compressorOperator)}
            </td>
            <td className={`${cell} text-center`}>
              {text(reception.hydrogeologist)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
