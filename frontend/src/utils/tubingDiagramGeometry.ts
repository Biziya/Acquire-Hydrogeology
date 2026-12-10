/**
 * Position the tubing shoe on the same vertical scale as the requested
 * drilling depth. Both depths are measured downwards from ground level.
 *
 * The realised acQuire collar depth must not be substituted for the
 * requested drilling depth here.
 */
export function tubingDiagramGeometry({
  tubingBottomDepth,
  requestedDepth,
  totalIntervalLength,
  boreholeY,
  boreholeHeight,
}: {
  tubingBottomDepth: number | null | undefined;
  requestedDepth: number | null | undefined;
  totalIntervalLength: number;
  boreholeY: number;
  boreholeHeight: number;
}) {
  const valid = (depth: number | null | undefined): depth is number =>
    depth != null && Number.isFinite(depth) && depth > 0;

  const savedBottom = valid(tubingBottomDepth) ? tubingBottomDepth : null;
  const holeDepth = valid(requestedDepth) ? requestedDepth : null;
  // A missing bottom is only a temporary drawing fallback; it is never
  // displayed or persisted as an entered tubing-bottom depth.
  const stringBottomDepth = savedBottom ?? Math.max(0, totalIntervalLength);
  const drawingDepth = holeDepth ?? (stringBottomDepth > 0 ? stringBottomDepth : 1);

  // During invalid editing (bottom deeper than requested), don't draw
  // outside the fixed A4 diagram. The input's existing validation handles it.
  const ratio = Math.min(1, Math.max(0, stringBottomDepth / drawingDepth));
  const stringBottomY = boreholeY + ratio * boreholeHeight;

  return {
    stringBottomDepth,
    stringBottomY,
    stringHeight: ratio * boreholeHeight,
    holeDepth,
    savedBottom,
    // When the shoe meets the hole bottom, draw one line/label. Invalid
    // over-depth entries are already warned about by the input, rather
    // than drawing a second label on top of the bottom-of-hole label.
    separateBottomMarker:
      savedBottom !== null &&
      holeDepth !== null &&
      savedBottom < holeDepth - 0.00001,
  };
}
