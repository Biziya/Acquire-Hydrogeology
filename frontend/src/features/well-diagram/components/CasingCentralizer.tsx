import type { CentralizerPosition } from "../utils/tubingCentralizerPosition.ts";
import {
  legacyCentralizerGeometry,
  positionedCentralizerGeometry,
} from "../utils/casingStringGeometry.ts";

type Props = {
  /** The joint's drawn left edge, width, top and height. */
  x: number;
  width: number;
  y: number;
  height: number;
  tubingX: number;
  tubingWidth: number;
  centralizerPosition: CentralizerPosition | null | undefined;
  fixedCentralizerDisplaySize: boolean;
};

/**
 * The centralizer clip - a physical fitting bolted onto one joint,
 * drawn as a bow-spring cage.
 */
export function CasingCentralizer({
  x,
  width,
  y,
  height,
  tubingX,
  tubingWidth,
  centralizerPosition,
  fixedCentralizerDisplaySize,
}: Props) {
  // A position is relative to THIS tube, not the whole string.
  // Match the field reference: a compact, steel-coloured
  // bow-spring sitting just outside the right pipe wall.
  // No rectangular backing, and no ring drawn over the tube.
  // Older rows without a position keep their previous shape;
  // do not silently assign a location to legacy records.
  if (centralizerPosition) {
    const {
      cage,
      sideX,
      cageWidth,
      midX,
      leftPinX,
      rightPinX,
      capHeight,
      topY,
      bottomY,
      middleY,
    } = positionedCentralizerGeometry(
      x,
      width,
      y,
      height,
      centralizerPosition,
      fixedCentralizerDisplaySize,
    );

    return (
      <g
        data-centralizer-position={centralizerPosition}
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
  const { drawHeight, drawY, collarHeight, bulge } = legacyCentralizerGeometry(
    y,
    height,
    tubingWidth,
    fixedCentralizerDisplaySize,
  );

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
}
