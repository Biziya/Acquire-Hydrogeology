/**
 * A shallow, slightly overhanging top cap, centred on the pipe directly
 * beneath it. This changes SVG presentation only; segment depth/length and
 * interval ordering must remain unchanged.
 */
export function tubingHeadCapGeometry({
  centerX,
  connectedPipeWidth,
  segmentY,
  segmentHeight,
}: {
  centerX: number;
  connectedPipeWidth: number;
  segmentY: number;
  segmentHeight: number;
}) {
  // The brim is about 28% wider than the pipe. The short lower collar
  // connects cleanly to the casing and makes the cap read as a fitting.
  const brimWidth = connectedPipeWidth * 1.28;
  const collarWidth = connectedPipeWidth * 1.08;
  const capHeight = Math.min(7, Math.max(5, segmentHeight));
  const brimHeight = capHeight * 0.34;
  const collarHeight = capHeight - brimHeight;
  // Anchor the collar's bottom to the adjacent pipe. Very short cap
  // intervals can render a fraction above their nominal y, visually only.
  const bottomY = segmentY + segmentHeight;

  return {
    brimX: centerX - brimWidth / 2,
    brimY: bottomY - capHeight,
    brimWidth,
    brimHeight,
    collarX: centerX - collarWidth / 2,
    collarY: bottomY - collarHeight,
    collarWidth,
    collarHeight,
  };
}
