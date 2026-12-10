import type {
  CasingSegment,
  ScreenCallout,
} from "#features/well-diagram/utils/casingString.ts";

export const METER_BOX_HEIGHT = 26;
export const METER_BOX_WIDTH = 70;
const LABEL_GAP = 5;

type LabelItem = {
  key: string;
  anchorY: number;
  height: number;
  preferredTop: number;
};

/**
 * Screen boundaries and reducers share the SAME right-hand label lane.
 * Place them together so neither screen boxes nor reducer text can collide.
 */
export function tubingDiagramLabelLane({
  callouts,
  segments,
  tubingX,
  tubingWidth,
  boreholeY,
  boreholeBottomY,
}: {
  callouts: ScreenCallout[];
  segments: CasingSegment[];
  tubingX: number;
  tubingWidth: number;
  boreholeY: number;
  boreholeBottomY: number;
}) {
  const LABEL_LEFT = tubingX + tubingWidth + 40;
  const LEADER_ELBOW_X = tubingX + tubingWidth + 25;
  const MAX_LABEL_BOTTOM = boreholeBottomY + 13;
  const MIN_LABEL_TOP = boreholeY - 4;

  const screenItems: LabelItem[] = callouts.map((callout, index) => ({
    key: `screen-${index}`,
    anchorY: callout.y,
    height: METER_BOX_HEIGHT,
    preferredTop: callout.y - METER_BOX_HEIGHT / 2,
  }));
  const reducerSegments = segments.filter((segment) => segment.shape === "wideCasing");
  const reducerItems: LabelItem[] = reducerSegments.map((segment) => ({
    key: `reducer-${segment.row.id}`,
    anchorY: segment.y,
    height: 17,
    preferredTop: segment.y - 8.5,
  }));

  const orderedLabels = [...screenItems, ...reducerItems].sort(
    (first, second) => first.anchorY - second.anchorY || first.key.localeCompare(second.key),
  );

  // First fit in depth order, then shift the entire group back inside the
  // drawable extent. A second reverse pass keeps the last item in range.
  const positionsOfLabels: number[] = [];
  for (const label of orderedLabels) {
    const previous = orderedLabels[positionsOfLabels.length - 1];
    const bottomOfPrevious = previous
      ? positionsOfLabels[positionsOfLabels.length - 1] + previous.height + LABEL_GAP
      : MIN_LABEL_TOP;
    positionsOfLabels.push(Math.max(label.preferredTop, bottomOfPrevious));
  }
  if (orderedLabels.length > 0) {
    const lastIndex = orderedLabels.length - 1;
    const excess = positionsOfLabels[lastIndex] + orderedLabels[lastIndex].height - MAX_LABEL_BOTTOM;
    if (excess > 0) {
      positionsOfLabels[lastIndex] -= excess;
      for (let index = lastIndex - 1; index >= 0; index -= 1) {
        positionsOfLabels[index] = Math.min(
          positionsOfLabels[index],
          positionsOfLabels[index + 1] - orderedLabels[index].height - LABEL_GAP,
        );
      }
      if (positionsOfLabels[0] < MIN_LABEL_TOP) {
        const shift = MIN_LABEL_TOP - positionsOfLabels[0];
        for (let index = 0; index <= lastIndex; index += 1) {
          positionsOfLabels[index] += shift;
        }
      }
    }
  }
  const labelTops = new Map(orderedLabels.map((label, index) => [label.key, positionsOfLabels[index]]));

  return { LABEL_LEFT, LEADER_ELBOW_X, reducerSegments, labelTops };
}
