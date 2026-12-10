import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { AIRLIFT_FLOW_LABELS } from "../../utils/airliftFlowLabels";
import type { RefObject } from "react";

import {
  calculateStepVolumeL,
  formatAirliftNumber,
  resolveEndTime,
} from "../../utils/airliftCalculations";

import type {
  AirliftHeader,
  AirliftReception,
  AirliftStep,
  AirliftTotals,
} from "../../types/airlift.types";

type Props = {
  printRef: RefObject<HTMLDivElement | null>;
  header: AirliftHeader;
  steps: AirliftStep[];
  reception: AirliftReception;
  totals: AirliftTotals;
};

function text(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  return String(value);
}

function depth(value: number | null): string {
  return value === null ? "" : formatAirliftNumber(value, 2);
}

function formatSheetDate(value: string | null | undefined): string {
  if (!value) return "";

  // Handle both ISO dates and SQL Server-style dates without timezone shifts.
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;

  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(value);
  if (us) return `${us[2].padStart(2, "0")}/${us[1].padStart(2, "0")}/${us[3]}`;

  return value;
}

/**
 * Cross section of the well, the equivalent of the drawing the Excel sheet
 * builds out of cell borders and fills in column B.
 */
function WellSchematic({ header }: { header: AirliftHeader }) {
  const scaleBottom = Math.max(
    header.theoreticalDepthM ?? 0,
    header.holeDepthAfterM ?? 0,
    header.holeDepthBeforeM ?? 0,
    header.screenBottomM ?? 0,
    1,
  );

  const groundY = 46;
  const bottomY = 352;

  const scale = (value: number) =>
    groundY + (value / scaleBottom) * (bottomY - groundY);

  const wellLeft = 118;
  const wellWidth = 34;
  const wellRight = wellLeft + wellWidth;
  const wellCentre = wellLeft + wellWidth / 2;

  const stickUpHeight = header.stickUpM ? 20 : 0;

  const holeBottom = header.holeDepthAfterM ?? header.holeDepthBeforeM ?? scaleBottom;
  const holeBottomY = scale(holeBottom);

  const staticLevel = header.staticLevelBeforeM ?? header.staticLevelAfterM;
  const staticY = staticLevel === null ? null : scale(staticLevel);

  const screenTopY = header.screenTopM === null ? null : scale(header.screenTopM);
  const screenBottomY =
    header.screenBottomM === null ? null : scale(header.screenBottomM);

  const theoreticalY =
    header.theoreticalDepthM === null ? null : scale(header.theoreticalDepthM);

  const airColumnY =
    header.airColumn.depthM === null ? null : scale(header.airColumn.depthM);

  return (
    <svg viewBox="0 0 300 380" className="h-[380px] w-[300px]">
      <defs>
        <pattern
          id="airlift-screen"
          width="8"
          height="4"
          patternUnits="userSpaceOnUse"
        >
          <rect width="8" height="4" fill="#ffffff" />
          <line x1="0" y1="1.5" x2="8" y2="1.5" stroke="#000" strokeWidth="0.9" />
        </pattern>
      </defs>

      {/* Ground level */}
      <line
        x1={wellLeft - 56}
        y1={groundY}
        x2={wellRight + 56}
        y2={groundY}
        stroke="#000"
        strokeWidth="1.4"
      />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => {
        const x = wellLeft - 56 + index * 20;

        return (
          <line
            key={index}
            x1={x}
            y1={groundY}
            x2={x - 5}
            y2={groundY + 5}
            stroke="#000"
            strokeWidth="0.7"
          />
        );
      })}

      {/* Stick-up above ground level */}
      {stickUpHeight > 0 && (
        <>
          <rect
            x={wellLeft}
            y={groundY - stickUpHeight}
            width={wellWidth}
            height={stickUpHeight}
            fill="#ffffff"
            stroke="#000"
            strokeWidth="1.1"
          />
          <text x={wellRight + 6} y={groundY - stickUpHeight + 10} fontSize="8">
            Stick-up {depth(header.stickUpM)} m
          </text>
        </>
      )}

      {/* Water inside the well */}
      {staticY !== null && (
        <rect
          x={wellLeft + 1}
          y={staticY}
          width={wellWidth - 2}
          height={holeBottomY - staticY}
          fill="#dbeafe"
        />
      )}

      {/* Screen section */}
      {screenTopY !== null && screenBottomY !== null && (
        <rect
          x={wellLeft + 1}
          y={screenTopY}
          width={wellWidth - 2}
          height={Math.max(screenBottomY - screenTopY, 3)}
          fill="url(#airlift-screen)"
          stroke="#000"
          strokeWidth="0.6"
        />
      )}

      {/* Casing */}
      <rect
        x={wellLeft}
        y={groundY}
        width={wellWidth}
        height={holeBottomY - groundY}
        fill="none"
        stroke="#000"
        strokeWidth="1.4"
      />

      {/* Air column */}
      {airColumnY !== null && header.airColumn.isUsed && (
        <>
          <line
            x1={wellCentre}
            y1={groundY - stickUpHeight}
            x2={wellCentre}
            y2={airColumnY}
            stroke="#000"
            strokeWidth="1.8"
          />
          <line
            x1={wellCentre}
            y1={airColumnY}
            x2={wellRight + 10}
            y2={airColumnY}
            stroke="#000"
            strokeWidth="0.5"
            strokeDasharray="2 2"
          />
          <text x={wellRight + 12} y={airColumnY + 3} fontSize="8">
            Air column {depth(header.airColumn.depthM)} m
          </text>
        </>
      )}

      {/* Static level */}
      {staticY !== null && (
        <>
          <line
            x1={wellLeft - 48}
            y1={staticY}
            x2={wellRight}
            y2={staticY}
            stroke="#1d4ed8"
            strokeWidth="1"
          />
          <polygon
            points={`${wellCentre - 5},${staticY - 7} ${wellCentre + 5},${staticY - 7} ${wellCentre},${staticY}`}
            fill="#1d4ed8"
          />
          <text x="4" y={staticY - 14} fontSize="8" fontWeight="bold">
            <LocalizedText messageKey="ui.staticLevel" /></text>
          <text x="4" y={staticY - 4} fontSize="8">
            Before {depth(header.staticLevelBeforeM)} m
          </text>
          <text x="4" y={staticY + 9} fontSize="8">
            After {depth(header.staticLevelAfterM)} m
          </text>
        </>
      )}

      {/* Screen depths on the left */}
      {screenTopY !== null && (
        <>
          <line
            x1={wellLeft - 40}
            y1={screenTopY}
            x2={wellLeft}
            y2={screenTopY}
            stroke="#000"
            strokeWidth="0.5"
            strokeDasharray="2 2"
          />
          <text x={wellLeft - 42} y={screenTopY - 2} fontSize="8" textAnchor="end">
            Screen {depth(header.screenTopM)} m
          </text>
        </>
      )}

      {screenBottomY !== null && (
        <>
          <line
            x1={wellLeft - 40}
            y1={screenBottomY}
            x2={wellLeft}
            y2={screenBottomY}
            stroke="#000"
            strokeWidth="0.5"
            strokeDasharray="2 2"
          />
          <text
            x={wellLeft - 42}
            y={screenBottomY + 8}
            fontSize="8"
            textAnchor="end"
          >
            {depth(header.screenBottomM)} m
          </text>
        </>
      )}

      {/* Depth of the hole before and after development */}
      <line
        x1={wellRight}
        y1={holeBottomY}
        x2={wellRight + 14}
        y2={holeBottomY}
        stroke="#000"
        strokeWidth="0.5"
        strokeDasharray="2 2"
      />
      <text x={wellRight + 16} y={holeBottomY - 3} fontSize="8" fontWeight="bold">
        Depth before {depth(header.holeDepthBeforeM)} m
      </text>
      <text x={wellRight + 16} y={holeBottomY + 7} fontSize="8">
        after {depth(header.holeDepthAfterM)} m
      </text>

      {/* Theoretical depth */}
      {theoreticalY !== null && (
        <>
          <line
            x1={wellLeft - 10}
            y1={theoreticalY}
            x2={wellRight + 10}
            y2={theoreticalY}
            stroke="#000"
            strokeWidth="0.9"
            strokeDasharray="4 2"
          />
          <text x={wellCentre} y={theoreticalY + 12} fontSize="8" textAnchor="middle">
            Theoretical Depth {depth(header.theoreticalDepthM)} m
          </text>
        </>
      )}
    </svg>
  );
}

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
          <WellSchematic header={header} />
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
