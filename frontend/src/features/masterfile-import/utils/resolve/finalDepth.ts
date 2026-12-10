// The hole's final depth: acQuire's against the workbook's.

/**
 * How far two depths may differ before it is worth saying so.
 *
 * Every depth in this database is DECIMAL(9,3), so a millimetre is the
 * finest distinction it can hold. Excel hands back the odd
 * 165.99999999999997 and nobody wants an issue raised for that.
 */
const DEPTH_TOLERANCE_M = 0.001;

/** What the view's depth and the workbook's own depth say together. */
export type FinalDepthVerdict =
  | { kind: "no-view-depth" }
  | { kind: "disagrees"; viewDepth: number; masterfileDepth: number }
  | { kind: "agrees" };

/**
 * Compares the hole's depth as acQuire reports it against the Final
 * Depth Instruction written in the workbook.
 *
 * The view is the authority now - `GeneralInfo.finalDepthInstruction`
 * is being retired - so a hole the view has no depth for cannot be
 * imported at all, and a workbook that disagrees with the view is
 * worth a look while somebody is sitting in front of the importer.
 * This is migration tooling for years of old spreadsheets, and a
 * disagreement is the kind of thing nobody will ever come back to.
 *
 * Null and undefined are absent, never 0: a hole planned to ground
 * level is a different statement from a hole with no planned depth,
 * and the whole point of the blocker is to catch the second one.
 */
export function compareFinalDepth(
  viewDepth: number | null | undefined,
  masterfileDepth: number | null | undefined,
): FinalDepthVerdict {
  if (viewDepth === null || viewDepth === undefined) {
    return { kind: "no-view-depth" };
  }

  // Nothing to disagree with: plenty of old workbooks leave it blank.
  if (masterfileDepth === null || masterfileDepth === undefined) {
    return { kind: "agrees" };
  }

  if (Math.abs(viewDepth - masterfileDepth) <= DEPTH_TOLERANCE_M) {
    return { kind: "agrees" };
  }

  return { kind: "disagrees", viewDepth, masterfileDepth };
}
