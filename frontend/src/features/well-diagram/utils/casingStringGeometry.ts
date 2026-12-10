// Pure drawing geometry for the shared CasingString renderer: where a
// segment's pipe (or head cap) sits, and the shape of a centralizer clip.

import { tubeWidthFor, type CasingSegment } from "./casingString.ts";
import { tubingHeadCapGeometry } from "./tubingHeadCapGeometry.ts";
import {
  compactCentralizerSideGeometry,
  type CentralizerPosition,
} from "./tubingCentralizerPosition.ts";

/** A segment's drawn width and left edge, plus its head-cap shape when it is one. */
export function casingSegmentGeometry({
  segments,
  index,
  tubingX,
  tubingWidth,
  referenceDiameter,
}: {
  segments: CasingSegment[];
  index: number;
  tubingX: number;
  tubingWidth: number;
  referenceDiameter: number;
}) {
  const { row, shape, y, height } = segments[index];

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

  return { width, x, headCap };
}

/** The right-hand bow-spring cage for a centralizer with an explicit position. */
export function positionedCentralizerGeometry(
  x: number,
  width: number,
  y: number,
  height: number,
  centralizerPosition: CentralizerPosition,
  fixedCentralizerDisplaySize: boolean,
) {
  const naturalCage = compactCentralizerSideGeometry(
    x,
    width,
    y,
    height,
    centralizerPosition,
  );
  // Preserve the visual size of the fitting even when its
  // selected tube is a tiny sliver on the page. The fitting
  // is centred at its upper/middle/lower anchor; it may
  // extend into adjacent vertical space, but never changes
  // the physical length or depth of any segment.
  const anchorFraction =
    centralizerPosition === "upper" ? 0.18 :
    centralizerPosition === "lower" ? 0.82 : 0.5;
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

  return {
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
  };
}

/** The older full-width bow spring, for rows that never recorded a position. */
export function legacyCentralizerGeometry(
  y: number,
  height: number,
  tubingWidth: number,
  fixedCentralizerDisplaySize: boolean,
) {
  const drawHeight = fixedCentralizerDisplaySize ? 12 : height;
  const drawY = fixedCentralizerDisplaySize
    ? y + height / 2 - drawHeight / 2
    : y;
  const collarHeight = Math.min(4, drawHeight / 4);
  const bulge = Math.min(9, drawHeight * 0.4, tubingWidth * 0.4);

  return { drawHeight, drawY, collarHeight, bulge };
}
