/** Non-blocking field guidance. Do not use these warnings to disable Save. */
export function aboveGroundDepth(
  intervalTotalM: number,
  tubingBottomM: number | null | undefined,
): number | null {
  if (
    !Number.isFinite(intervalTotalM) || intervalTotalM <= 0 ||
    tubingBottomM == null || !Number.isFinite(tubingBottomM) || tubingBottomM <= 0
  ) return null;
  // Negative means tubing extends above the ground reference.
  return tubingBottomM - intervalTotalM;
}

export function isAboveGroundOutsideRange(value: number | null): boolean {
  return value !== null && (value < -1 - 1e-7 || value > -0.3 + 1e-7);
}

export function bottomClearance(
  requestedDrillingDepthM: number | null | undefined,
  tubingBottomM: number | null | undefined,
): number | null {
  if (
    requestedDrillingDepthM == null || !Number.isFinite(requestedDrillingDepthM) || requestedDrillingDepthM <= 0 ||
    tubingBottomM == null || !Number.isFinite(tubingBottomM) || tubingBottomM <= 0
  ) return null;
  return requestedDrillingDepthM - tubingBottomM;
}

export function isBottomClearanceBelowMinimum(clearance: number | null): boolean {
  return clearance !== null && clearance >= 0 && clearance < 3 - 1e-7;
}
