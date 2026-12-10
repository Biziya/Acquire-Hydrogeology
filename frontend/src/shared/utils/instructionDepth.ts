/**
 * Design (requested) depth belongs to General Info/Drilling Instruction.
 * The acQuire collar `maxDepth` is the realised depth and is deliberately
 * not used as a substitute for a blank instruction depth.
 */
export function requestedDrillingDepth(
  generalInfo: { finalDepthInstruction?: number | null } | null | undefined,
): number | null {
  const depth = generalInfo?.finalDepthInstruction;
  return depth == null || !Number.isFinite(depth) ? null : depth;
}

/** Tubing is designed relative to the requested, not realised, hole depth. */
export function tubingDepthExceedsInstruction(
  tubingBottomDepth: number | null | undefined,
  instructionDepth: number | null | undefined,
): boolean {
  return (
    tubingBottomDepth != null &&
    Number.isFinite(tubingBottomDepth) &&
    instructionDepth != null &&
    Number.isFinite(instructionDepth) &&
    tubingBottomDepth > instructionDepth
  );
}
