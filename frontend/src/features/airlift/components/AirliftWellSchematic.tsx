import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";

import { depth } from "../utils/airliftPrintFormat";
import type { AirliftHeader } from "../types";

/**
 * Cross section of the well, the equivalent of the drawing the Excel sheet
 * builds out of cell borders and fills in column B.
 */
export function AirliftWellSchematic({ header }: { header: AirliftHeader }) {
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
