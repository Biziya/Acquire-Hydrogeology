import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useId } from "react";
import type {
  LithologyLayer,
  LithologyType,
} from "../../types/lithology.types";

interface Props {
  layers?: LithologyLayer[];
  maxDepth: number;
}

function doLayersOverlap(layersToCheck: LithologyLayer[]): boolean {
  for (let index = 1; index < layersToCheck.length; index += 1) {
    const previousLayer = layersToCheck[index - 1];
    const currentLayer = layersToCheck[index];

    const previousTo = previousLayer.toDepth ?? 0;
    const currentFrom = currentLayer.fromDepth ?? 0;

    if (currentFrom < previousTo) {
      return true;
    }
  }

  return false;
}

function wrapSvgText(text: string, maxCharsPerLine: number): string[] {
  if (!text) return [""];

  const words = text.split(" ");
  const lines: string[] = [];

  let currentLine = "";

  words.forEach((word) => {
    const testLine = currentLine ? `${currentLine} ${word}` : word;

    if (testLine.length > maxCharsPerLine) {
      if (currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        lines.push(word);
        currentLine = "";
      }
    } else {
      currentLine = testLine;
    }
  });

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

export function LithologicalLogDiagram({ layers = [], maxDepth }: Props) {
  const { t } = useTranslation();
  const reactId = useId();
  const safeId = reactId.replace(/:/g, "");

  const sandPatternId = `sand-pattern-${safeId}`;
  const clayPatternId = `clay-pattern-${safeId}`;
  const redPatternId = `red-pattern-${safeId}`;

  // Change these only if you want to move the whole diagram
  const startX = 0;
  const startY = 0;

  // These values align with the borehole instruction diagram
  const bodyTopY = 70;
  const bodyHeight = 630;
  const bodyBottomY = bodyTopY + bodyHeight;

  const headerHeight = 34;
  const tableY = bodyTopY - headerHeight;

  const depthColWidth = 48;
  const lithologyColWidth = 52;
  const descriptionColWidth = 190;

  const tableX = 10;
  const tableWidth = depthColWidth + lithologyColWidth + descriptionColWidth;

  const depthColX = tableX;
  const lithologyColX = tableX + depthColWidth;
  const descriptionColX = tableX + depthColWidth + lithologyColWidth;

  function depthToY(depth: number) {
    if (!Number.isFinite(depth) || maxDepth <= 0) {
      return bodyTopY;
    }

    const clampedDepth = Math.max(0, Math.min(depth, maxDepth));

    return bodyTopY + (clampedDepth / maxDepth) * bodyHeight;
  }

  function getPattern(type: LithologyType) {
    if (type === "clay") return `url(#${clayPatternId})`;
    if (type === "mineralizedSand") return `url(#${redPatternId})`;

    return `url(#${sandPatternId})`;
  }

  // A layer with either depth still blank is mid-edit, not drawable. The
  // null checks are explicit because Number(null) is 0, which would have
  // silently drawn an unfinished layer from the surface.
  const validLayers = layers
    .filter(
      (layer): layer is LithologyLayer & { fromDepth: number; toDepth: number } =>
        layer.fromDepth !== null &&
        layer.toDepth !== null &&
        Number.isFinite(layer.fromDepth) &&
        Number.isFinite(layer.toDepth) &&
        layer.toDepth > layer.fromDepth,
    )
    .sort((first, second) => first.fromDepth - second.fromDepth);

  const hasOverlap = doLayersOverlap(validLayers);

  /*
   * The scale needs a real depth to divide by. With a blank or zero
   * final depth every layer mapped to bodyTopY and the log drew them
   * stacked on top of each other at the surface (TC-DRIL-212,
   * TC-REAM-212). Nothing is drawn in that state and the sheet says
   * why instead.
   */
  const hasUsableScale = Number.isFinite(maxDepth) && maxDepth > 0;

  /*
   * An overlap used to blank the log entirely — `hasOverlap ? [] : ...`
   * — so one bad pair of depths hid every correct layer with no way to
   * see what was wrong (TC-DRIL-313, TC-REAM-313). The valid layers
   * draw now and the overlap is flagged in the margin instead.
   */
  const drawableLayers = hasUsableScale ? validLayers : [];

  const depthMarks = hasUsableScale
    ? Array.from(
        new Set<number>([
          0,
          maxDepth,
          ...drawableLayers.flatMap((layer) => [layer.fromDepth, layer.toDepth]),
        ]),
      ).sort((first, second) => first - second)
    : [];

  return (
    <div className="h-[820px] w-[320px]">
      <svg
        viewBox="0 0 320 820"
        className="h-full w-full"
        role="img"
        aria-label={t("ui.lithologicalLogDiagram")}
      >
        <defs>
          <pattern
            id={sandPatternId}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
          >
            <rect width="6" height="6" fill="#ffd72a" />
            <circle cx="1.5" cy="1.5" r="0.7" fill="#000" />
            <circle cx="4.5" cy="4.5" r="0.7" fill="#000" />
          </pattern>

          <pattern
            id={clayPatternId}
            width="6"
            height="4"
            patternUnits="userSpaceOnUse"
          >
            <rect width="6" height="4" fill="#b9b9b9" />
            <line x1="0" y1="1" x2="6" y2="1" stroke="#000" strokeWidth="0.6" />
            <line x1="0" y1="3" x2="6" y2="3" stroke="#000" strokeWidth="0.6" />
          </pattern>

          <pattern
            id={redPatternId}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
          >
            <rect width="6" height="6" fill="#ff1f1f" />
            <circle cx="1.5" cy="1.5" r="0.7" fill="#000" />
            <circle cx="4.5" cy="4.5" r="0.7" fill="#000" />
          </pattern>
        </defs>

        <g transform={`translate(${startX} ${startY})`}>
          {/* Outer table */}
          <rect
            x={tableX}
            y={tableY}
            width={tableWidth}
            height={headerHeight + bodyHeight}
            fill="#fff"
            stroke="#000"
            strokeWidth="1.4"
          />

          {/* Header separator */}
          <line
            x1={tableX}
            y1={bodyTopY}
            x2={tableX + tableWidth}
            y2={bodyTopY}
            stroke="#000"
            strokeWidth="1.4"
          />

          {/* Column separators */}
          <line
            x1={lithologyColX}
            y1={tableY}
            x2={lithologyColX}
            y2={bodyBottomY}
            stroke="#000"
            strokeWidth="1.4"
          />

          <line
            x1={descriptionColX}
            y1={tableY}
            x2={descriptionColX}
            y2={bodyBottomY}
            stroke="#000"
            strokeWidth="1.4"
          />

          {/* Header labels */}
          <text
            x={depthColX + depthColWidth / 2}
            y={tableY + 21}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
          >
            <LocalizedText messageKey="ui.depth" /></text>

          <text
            x={lithologyColX + lithologyColWidth / 2}
            y={tableY + 15}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fontStyle="italic"
          >
            <LocalizedText messageKey="ui.litholo" /></text>

          <text
            x={lithologyColX + lithologyColWidth / 2}
            y={tableY + 25}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fontStyle="italic"
          >
            <LocalizedText messageKey="ui.gy" /></text>

          <text
            x={descriptionColX + descriptionColWidth / 2}
            y={tableY + 21}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
          >
            <LocalizedText messageKey="ui.description" /></text>

          {/*
            Sits just above the log body rather than across the middle
            of it, so the layers it is warning about stay readable.
          */}
          {hasUsableScale && hasOverlap && (
            <text
              x={tableX}
              y={bodyTopY - 6}
              fontSize="9"
              fontWeight="700"
              fill="#a32a20"
            >
              <LocalizedText messageKey="ui.depthIntervalsOverlap" /></text>
          )}

          {!hasUsableScale && (
            <text
              x={tableX + tableWidth / 2}
              y={bodyTopY + 40}
              textAnchor="middle"
              fontSize="10"
              fill="#5a6a78"
            >
              <LocalizedText messageKey="ui.setTheFinalDepthOnGeneralInfo" /></text>
          )}

          {/* Draw lithology blocks */}
          {drawableLayers.map((layer) => {
            const y1 = depthToY(layer.fromDepth);
            const y2 = depthToY(layer.toDepth);
            const height = Math.max(0, y2 - y1);

            return (
              <g key={layer.id}>
                <rect
                  x={lithologyColX}
                  y={y1}
                  width={lithologyColWidth}
                  height={height}
                  fill={getPattern(layer.lithologyType)}
                  stroke="#000"
                  strokeWidth="0.9"
                />

                <line
                  x1={tableX}
                  y1={y1}
                  x2={tableX + tableWidth}
                  y2={y1}
                  stroke="#000"
                  strokeWidth="0.8"
                />

                <line
                  x1={tableX}
                  y1={y2}
                  x2={tableX + tableWidth}
                  y2={y2}
                  stroke="#000"
                  strokeWidth="0.8"
                />

                <text
                  x={descriptionColX + descriptionColWidth / 2}
                  y={y1 + height / 2}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="8"
                  fontWeight="700"
                  fontStyle="italic"
                >
                  {wrapSvgText(layer.description, 38).map(
                    (line, index, lines) => (
                      <tspan
                        key={`${layer.id}-${index}`}
                        x={descriptionColX + descriptionColWidth / 2}
                        dy={
                          index === 0 ? `${-(lines.length - 1) * 5}px` : "10px"
                        }
                      >
                        {line}
                      </tspan>
                    ),
                  )}
                </text>
              </g>
            );
          })}

          {/* Depth labels */}
          {depthMarks.map((depth) => {
            const y = depthToY(depth);

            return (
              <text
                key={depth}
                x={tableX + 4}
                y={depth === 0 ? y + 12 : y - 3}
                fontSize="9"
                fontWeight="700"
              >
                {depth}
              </text>
            );
          })}
          {/* Legend */}
          <rect
            x="10"
            y="720"
            width="16"
            height="16"
            fill={`url(#${sandPatternId})`}
            stroke="#000"
            strokeWidth="1"
          />

          <text x="30" y="732" fontSize="10" fontStyle="italic" fill="#000">
            <LocalizedText messageKey="sheet.sand" /></text>

          <rect
            x="75"
            y="720"
            width="16"
            height="16"
            fill={`url(#${clayPatternId})`}
            stroke="#000"
            strokeWidth="1"
          />

          <text x="95" y="732" fontSize="10" fontStyle="italic" fill="#000">
            <LocalizedText messageKey="sheet.clay" /></text>

          <rect
            x="138"
            y="720"
            width="16"
            height="16"
            fill={`url(#${redPatternId})`}
            stroke="#000"
            strokeWidth="1"
          />

          <text x="158" y="732" fontSize="10" fontStyle="italic" fill="#000">
            <LocalizedText messageKey="ui.mineral" /></text>
        </g>
      </svg>
    </div>
  );
}
