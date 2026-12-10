// src/utils/casingDiameter.ts
//
// How a casing size is written on an instruction sheet, and what
// diameter the geometry behind it should use.
//
// Casing is specified by its nominal size - DN 100 - but the hole it
// fills cares about its real outside diameter, 113 mm. The sheets used
// to print only the converted OD, so a hydrogeologist reading "113 mm"
// had to know the table by heart to tell which casing had been
// ordered. The number they work from is the DN.
//
// The two are kept apart deliberately: `formatCasingDiameter` is for
// the eye, `resolveCasingOdMm` is for the arithmetic. The L/m figure
// and the width of the casing in the diagram are physical quantities
// and stay on the OD - a DN number is a label, not a measurement, and
// computing a volume from it would be wrong by about 25%.
//
// Kept free of imports so it can be unit tested directly.

/**
 * Outer diameter in mm for a nominal (DN) casing size.
 *
 * PVC well casing ODs are standard, so the OD is derived rather than
 * entered - DN 100 is 113 mm. Moved here from
 * mapCompletionInstructionToReport so the label and the geometry read
 * the same table.
 */
export const CASING_OD_BY_DN: Record<number, number> = {
  100: 113,
  125: 140,
  150: 160,
};

/**
 * Whether a recorded diameter is a real size.
 *
 * Both `diameterDn` and `diameterOd` are independently nullable on the
 * tubing instruction, and a 0 reaches here from older rows that were
 * defaulted rather than left empty. Unlike a depth, where 0 is a real
 * reading at ground level, there is no such thing as DN 0 or a casing
 * 0 mm across - so here, and only here, 0 counts as absent.
 */
function isRealSize(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * The casing's outside diameter in mm, for volumes and for drawing.
 *
 * The recorded OD wins; failing that it is derived from the nominal
 * size. Returns null when neither is known, so the caller decides what
 * a missing diameter means rather than inheriting a 0 that would draw
 * a casing with no wall and report 0 L/m as though it were measured.
 */
export function resolveCasingOdMm(
  diameterDn: number | null | undefined,
  diameterOd: number | null | undefined,
  tubingSizes?: readonly { nominalDn: number; outsideMm: number | null }[],
): number | null {
  if (isRealSize(diameterOd)) return diameterOd;

  if (isRealSize(diameterDn)) {
    // When actual reference rows are supplied, they are authoritative.
    // Do NOT silently fall back to hardcoded values or DN/inside diameter.
    const derived = tubingSizes
      ? tubingSizes.find((row) => row.nominalDn === diameterDn)?.outsideMm
      : CASING_OD_BY_DN[diameterDn];

    if (isRealSize(derived)) return derived;
  }

  return null;
}

/**
 * The casing size as it should be printed on the sheet.
 *
 * Four cases, each saying plainly which kind of number is on show:
 *
 *   DN and OD known      "DN 100 (113 mm)"
 *   DN only, off-table   "DN 200"
 *   OD only              "OD 113 mm"
 *   neither              ""
 *
 * The second case is a DN the OD table has no row for. It is still the
 * size that was ordered, so it is printed rather than dropped - with
 * no millimetres beside it, because none are known.
 *
 * The third is tagged "OD" rather than left bare: without the tag a
 * reader has no way to tell 113 is an outside diameter and not a
 * nominal one, which is the confusion this whole change is about.
 *
 * The fourth returns an empty string, not "0 mm". Nothing recorded is
 * not a casing of zero width.
 */
export function formatCasingDiameter(
  diameterDn: number | null | undefined,
  diameterOd: number | null | undefined,
  tubingSizes?: readonly { nominalDn: number; outsideMm: number | null }[],
): string {
  const odMm = resolveCasingOdMm(diameterDn, diameterOd, tubingSizes);

  if (isRealSize(diameterDn)) {
    return odMm === null
      ? `DN ${diameterDn}`
      : `DN ${diameterDn} (${odMm} mm)`;
  }

  return odMm === null ? "" : `OD ${odMm} mm`;
}
