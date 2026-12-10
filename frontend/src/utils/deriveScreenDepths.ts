import { resolveTubeShape, isScreenShape } from "#features/well-diagram/utils/casingEquipment.ts";

import type { CasingEquipment } from "#shared/types/common.types.ts";
import type { TubingInterval } from "../types/tubingInstruction.types";

/**
 * Screen top and bottom depth, derived from the intervals.
 *
 * Mirrors the diagram: intervals are walked bottom-up from tubingBottomDepth,
 * so each interval's *bottom* sits at the running depth and its top is that
 * depth minus its own length. Deeper = larger number.
 *
 * Returns the shallowest top and deepest bottom across every screen interval,
 * so a screen split into several rows is reported as one span.
 */
export function deriveScreenDepths(
  intervals: TubingInterval[],
  casingEquipments: CasingEquipment[],
  tubingBottomDepth: number | null,
): { screenTopDepth: number | null; screenBottomDepth: number | null } {
  if (!tubingBottomDepth || intervals.length === 0) {
    return { screenTopDepth: null, screenBottomDepth: null };
  }

  const bottomToTop = [...intervals].sort((a, b) => a.sequence - b.sequence);

  let cumulativeLength = 0;
  let deepestBottom: number | null = null;
  let shallowestTop: number | null = null;

  for (const interval of bottomToTop) {
    const bottom = tubingBottomDepth - cumulativeLength;
    const top = bottom - interval.length;

    cumulativeLength += interval.length;

    const isScreen = isScreenShape(
      resolveTubeShape(casingEquipments, interval.tubeTypeId),
    );

    if (!isScreen) {
      continue;
    }

    deepestBottom =
      deepestBottom === null ? bottom : Math.max(deepestBottom, bottom);
    shallowestTop = shallowestTop === null ? top : Math.min(shallowestTop, top);
  }

  return { screenTopDepth: shallowestTop, screenBottomDepth: deepestBottom };
}
