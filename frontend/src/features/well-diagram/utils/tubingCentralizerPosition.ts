/** Locate a compact bow-spring clip on one tube only, not on the whole well. */
export type CentralizerPosition = "upper" | "middle" | "lower";

export function compactCentralizerGeometry(
  y: number,
  height: number,
  position: CentralizerPosition,
): { y: number; height: number } {
  // A 5.73m pipe may occupy only ~20px on the A4 diagram. A cage that
  // is 30% of that height is hardly visible, while a full-height cage
  // makes upper/middle/lower indistinguishable. Use a compact size and
  // always keep it inside the selected pipe's bounds.
  const cageHeight = Math.min(height, 15, Math.max(6, height * 0.56));
  const fraction = position === "upper" ? 0.18 : position === "middle" ? 0.5 : 0.82;
  const maxOffset = Math.max(0, height - cageHeight);
  const offset = Math.max(0, Math.min(maxOffset, fraction * height - cageHeight / 2));
  return { y: y + offset, height: cageHeight };
}

/** Geometry of the side-mounted (right-hand) bow spring on a selected pipe. */
export function compactCentralizerSideGeometry(
  pipeX: number,
  pipeWidth: number,
  tubeY: number,
  tubeHeight: number,
  position: CentralizerPosition,
): { x: number; y: number; width: number; height: number } {
  const clip = compactCentralizerGeometry(tubeY, tubeHeight, position);
  return {
    x: pipeX + pipeWidth + 1,
    y: clip.y,
    width: Math.min(12, Math.max(5, clip.height * 0.75)),
    height: clip.height,
  };
}
