import type { ReactNode } from "react";
import { compactCentralizerSideGeometry } from "../../utils/tubingCentralizerPosition.ts";
import { tubingHeadCapGeometry } from "../../utils/tubingHeadCapGeometry.ts";

import type { TubeShape } from "../../utils/casingEquipment";
import {
  tubeWidthFor,
  type CasingSegment,
  type ScreenCallout,
} from "../../utils/casingString";

/**
 * The casing string, drawn the same way wherever it appears.
 *
 * Both instruction sheets show the same physical string and used to
 * draw it from two separate copies of this code, which had drifted
 * apart in width, centralizers, cap size and the screen callouts. This
 * is the single rendering, so the two sheets are identical by
 * construction rather than by agreement.
 *
 * What stays with the caller is only what genuinely differs between the
 * sheets: the pattern ids (each diagram mints its own, so two diagrams
 * on one page cannot collide) and the Start/End callout boxes, whose
 * geometry has to dodge whatever columns sit beside each diagram.
 */

export type CasingPatternIds = {
  pvc: string;
  screen: string;
  wellHeadCap: string;
  bottomCap: string;
};

type Props = {
  segments: CasingSegment[];
  callouts: ScreenCallout[];

  /** Left edge and width of a nominal, undimensioned pipe. */
  tubingX: number;
  tubingWidth: number;

  /** The diameter `tubingWidth` represents. */
  referenceDiameter: number;

  patternIds: CasingPatternIds;

  /** Draws one Start or End callout in the sheet's own geometry. */
  renderCallout?: (callout: ScreenCallout) => ReactNode;

  /** On Tubing only, keep bow-spring clips legible on very short segments. */
  fixedCentralizerDisplaySize?: boolean;
};

/** A segment's fill, chosen by what the equipment is. */
function fillFor(shape: TubeShape, patternIds: CasingPatternIds): string {
  switch (shape) {
    case "screen":
      return `url(#${patternIds.screen})`;

    // A centraliser and a head cap are both drawn with the wellhead
    // hatch; they are the two fittings rather than lengths of pipe.
    case "centraliser":
    case "headCap":
      return `url(#${patternIds.wellHeadCap})`;

    case "bottomCap":
      return `url(#${patternIds.bottomCap})`;

    /*
     * The reducer, orange as in the masterfile, and a flat fill
     * rather than the PVC hatch so it reads at a glance. It is the
     * one joint that says where the string steps from the upper
     * diameter to the lower, which is what divides the well into its
     * upper and lower sections.
     */
    case "wideCasing":
      return "#f59e0b";

    case "casing":
    case "unknown":
    default:
      return `url(#${patternIds.pvc})`;
  }
}

/**
 * Below this a segment is a sliver, and its number would print on top
 * of its neighbour's rather than beside its own joint.
 */
const NUMBER_MIN_HEIGHT = 10;

/** Below this there is no room for the centralizer cage to read. */
const CENTRALIZER_MIN_HEIGHT = 4;

export function CasingString({
  segments,
  callouts,
  tubingX,
  tubingWidth,
  referenceDiameter,
  patternIds,
  renderCallout,
  fixedCentralizerDisplaySize = false,
}: Props) {
  return (
    <>
      {segments.map((segment, index) => {
        const { row, shape, y, height } = segment;

        if (height <= 0) return null;

        const width = tubeWidthFor({
          shape,
          diameter: row.diameter,
          referenceDiameter,
          tubingWidth,
        });

        // Centred on the nominal pipe, so a wider fitting straddles the
        // string rather than growing off one side of it.
        const x = tubingX + (tubingWidth - width) / 2;

        // The head cap sits on the pipe directly beneath it. Use that
        // pipe's drawn width, not the cap row's (possibly absent) diameter.
        const connected = segments[index - 1];
        const connectedPipeWidth = connected
          ? tubeWidthFor({
              shape: connected.shape,
              diameter: connected.row.diameter,
              referenceDiameter,
              tubingWidth,
            })
          : width;
        const headCap =
          shape === "headCap"
            ? tubingHeadCapGeometry({
                centerX: tubingX + tubingWidth / 2,
                connectedPipeWidth,
                segmentY: y,
                segmentHeight: height,
              })
            : null;

        return (
          <g key={row.id}>
            {headCap ? (
              <g data-tubing-head-cap="true">
                {/* Short collar rests on the tube; the wider brim reads
                    clearly as a cap, using the existing wellhead hatch. */}
                <rect
                  x={headCap.collarX}
                  y={headCap.collarY}
                  width={headCap.collarWidth}
                  height={headCap.collarHeight}
                  fill={fillFor(shape, patternIds)}
                  stroke="#000"
                  strokeWidth="1"
                />
                <rect
                  x={headCap.brimX}
                  y={headCap.brimY}
                  width={headCap.brimWidth}
                  height={headCap.brimHeight}
                  fill={fillFor(shape, patternIds)}
                  stroke="#000"
                  strokeWidth="1"
                />
              </g>
            ) : (
              <>
                <rect
                  x={x}
                  y={y}
                  width={width}
                  height={height}
                  fill={fillFor(shape, patternIds)}
                  stroke="#000"
                  strokeWidth="1"
                />

                {/* Joint separator, at the head of each segment. */}
                <line
                  x1={x}
                  x2={x + width}
                  y1={y}
                  y2={y}
                  stroke="#000"
                  strokeWidth="0.8"
                />
              </>
            )}

            {/*
              The centralizer clip - a physical fitting bolted onto this
              joint, which is a different thing from a centraliser
              joint in the equipment list. Drawn as a bow-spring cage:
              collar bands top and bottom with two ribs bulging out.
            */}
            {row.hasCentralizer &&
              (fixedCentralizerDisplaySize || height >= CENTRALIZER_MIN_HEIGHT) &&
              (() => {
                // A position is relative to THIS tube, not the whole string.
                // Match the field reference: a compact, steel-coloured
                // bow-spring sitting just outside the right pipe wall.
                // No rectangular backing, and no ring drawn over the tube.
                // Older rows without a position keep their previous shape;
                // do not silently assign a location to legacy records.
                if (row.centralizerPosition) {
                  const naturalCage = compactCentralizerSideGeometry(
                    x,
                    width,
                    y,
                    height,
                    row.centralizerPosition,
                  );
                  // Preserve the visual size of the fitting even when its
                  // selected tube is a tiny sliver on the page. The fitting
                  // is centred at its upper/middle/lower anchor; it may
                  // extend into adjacent vertical space, but never changes
                  // the physical length or depth of any segment.
                  const anchorFraction =
                    row.centralizerPosition === "upper" ? 0.18 :
                    row.centralizerPosition === "lower" ? 0.82 : 0.5;
                  const cage = fixedCentralizerDisplaySize
                    ? {
                        x: naturalCage.x,
                        y: y + height * anchorFraction - 6,
                        height: 12,
                        width: 9,
                      }
                    : naturalCage;
                  const sideX = cage.x;
                  const cageWidth = cage.width;
                  const midX = sideX + cageWidth / 2;
                  const leftPinX = sideX + cageWidth * 0.3;
                  const rightPinX = sideX + cageWidth * 0.7;
                  const capHeight = Math.min(2.4, cage.height * 0.16);
                  const topY = cage.y + capHeight / 2;
                  const bottomY = cage.y + cage.height - capHeight / 2;
                  const middleY = cage.y + cage.height / 2;

                  return (
                    <g
                      data-centralizer-position={row.centralizerPosition}
                      data-centralizer-side="right"
                    >
                      {/* Filled bow silhouette: the background is a curved
                          cage, not the white rectangle in the reference. */}
                      <path
                        d={`M ${leftPinX} ${topY}
                          C ${sideX - 1.3} ${cage.y + cage.height * 0.22},
                            ${sideX - 1.3} ${cage.y + cage.height * 0.78},
                            ${leftPinX} ${bottomY}
                          L ${rightPinX} ${bottomY}
                          C ${sideX + cageWidth + 1.3} ${cage.y + cage.height * 0.78},
                            ${sideX + cageWidth + 1.3} ${cage.y + cage.height * 0.22},
                            ${rightPinX} ${topY} Z`}
                        fill="#f8fafc"
                        fillOpacity="0.95"
                        stroke="#475569"
                        strokeWidth="1.15"
                      />
                      {/* A visible spring rib, as on the existing oval fitting. */}
                      <path
                        d={`M ${midX} ${topY}
                          Q ${midX + cageWidth * 0.26} ${middleY}
                            ${midX} ${bottomY}`}
                        fill="none"
                        stroke="#64748b"
                        strokeWidth="1.25"
                      />
                      {/* Short steel collars at both ends. */}
                      <rect
                        x={leftPinX - 0.6}
                        y={cage.y}
                        width={rightPinX - leftPinX + 1.2}
                        height={capHeight}
                        rx="0.6"
                        fill="#475569"
                        stroke="#334155"
                        strokeWidth="0.5"
                      />
                      <rect
                        x={leftPinX - 0.6}
                        y={cage.y + cage.height - capHeight}
                        width={rightPinX - leftPinX + 1.2}
                        height={capHeight}
                        rx="0.6"
                        fill="#475569"
                        stroke="#334155"
                        strokeWidth="0.5"
                      />
                    </g>
                  );
                }

                // Legacy rows can have a centralizer without an explicit
                // upper/middle/lower position. Keep their blue bow-spring
                // at a readable fixed display height on Tubing as well.
                const drawHeight = fixedCentralizerDisplaySize ? 12 : height;
                const drawY = fixedCentralizerDisplaySize
                  ? y + height / 2 - drawHeight / 2
                  : y;
                const collarHeight = Math.min(4, drawHeight / 4);
                const bulge = Math.min(9, drawHeight * 0.4, tubingWidth * 0.4);

                return (
                  <g>
                    <rect
                      x={tubingX - 2}
                      y={drawY}
                      width={tubingWidth + 4}
                      height={collarHeight}
                      fill="#1d4ed8"
                    />

                    <rect
                      x={tubingX - 2}
                      y={drawY + drawHeight - collarHeight}
                      width={tubingWidth + 4}
                      height={collarHeight}
                      fill="#1d4ed8"
                    />

                    <path
                      d={`M ${tubingX} ${drawY + collarHeight}
                        C ${tubingX - bulge} ${drawY + drawHeight * 0.3},
                          ${tubingX - bulge} ${drawY + drawHeight * 0.7},
                          ${tubingX} ${drawY + drawHeight - collarHeight}`}
                      fill="none"
                      stroke="#1d4ed8"
                      strokeWidth="1.5"
                    />

                    <path
                      d={`M ${tubingX + tubingWidth} ${drawY + collarHeight}
                        C ${tubingX + tubingWidth + bulge} ${drawY + drawHeight * 0.3},
                          ${tubingX + tubingWidth + bulge} ${drawY + drawHeight * 0.7},
                          ${tubingX + tubingWidth} ${drawY + drawHeight - collarHeight}`}
                      fill="none"
                      stroke="#1d4ed8"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })()}

            {height >= NUMBER_MIN_HEIGHT && (
              <text
                x={tubingX - 10}
                y={y + 10}
                textAnchor="middle"
                fontSize="9"
                fontWeight="900"
                fill="#000"
              >
                {row.sequence}
              </text>
            )}
          </g>
        );
      })}

      {renderCallout &&
        callouts.map((callout) => (
          <g key={`${callout.kind}-${callout.y}`}>{renderCallout(callout)}</g>
        ))}
    </>
  );
}
