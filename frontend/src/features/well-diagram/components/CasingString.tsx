import type { ReactNode } from "react";

import type { TubeShape } from "../utils/casingEquipment";
import type {
  CasingSegment,
  ScreenCallout,
} from "../utils/casingString";
import { casingSegmentGeometry } from "../utils/casingStringGeometry.ts";
import { CasingCentralizer } from "./CasingCentralizer.tsx";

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

        const { width, x, headCap } = casingSegmentGeometry({
          segments,
          index,
          tubingX,
          tubingWidth,
          referenceDiameter,
        });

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
              (fixedCentralizerDisplaySize || height >= CENTRALIZER_MIN_HEIGHT) && (
                <CasingCentralizer
                  x={x}
                  width={width}
                  y={y}
                  height={height}
                  tubingX={tubingX}
                  tubingWidth={tubingWidth}
                  centralizerPosition={row.centralizerPosition}
                  fixedCentralizerDisplaySize={fixedCentralizerDisplaySize}
                />
              )}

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
