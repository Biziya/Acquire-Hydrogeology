// src/utils/casingVolume.ts
//
// Kept free of imports so it can be unit tested directly.

/** Litres held by one metre of pipe of the given outside diameter. */
export function litresPerMetre(outsideDiameterMm: number): number {
  return Math.PI * (outsideDiameterMm / 2000) ** 2 * 1000;
}

/**
 * Total casing volume, the masterfile's Caliper!H4:
 *
 *   =IF(General_Info!B24="Yes",
 *       R8*(L21-D14) + R9*(L47-L21),
 *       R8*L47)
 *
 * R8 and R9 are the litres per metre of the upper and lower casing, L21
 * is the crossover depth, L47 the tubing bottom and D14 the ground
 * level, which is always 0. So a string with a crossover is measured in
 * two parts and one without it in a single part.
 *
 * This was a number the user had to work out and type, which is exactly
 * the sort of arithmetic the sheet did for them. Returns null when an
 * input is missing, so the field stays blank rather than showing a
 * confident zero.
 */
export function calculateCasingVolume({
  upperCasingOdMm,
  lowerCasingOdMm,
  crossoverDepthM,
  tubingBottomDepthM,
  hasCrossover,
}: {
  upperCasingOdMm: number | null;
  lowerCasingOdMm: number | null;
  crossoverDepthM: number | null;
  tubingBottomDepthM: number | null;
  hasCrossover: boolean;
}): number | null {
  if (upperCasingOdMm === null || upperCasingOdMm <= 0) return null;
  if (tubingBottomDepthM === null || tubingBottomDepthM <= 0) return null;

  if (!hasCrossover) {
    return litresPerMetre(upperCasingOdMm) * tubingBottomDepthM;
  }

  if (lowerCasingOdMm === null || lowerCasingOdMm <= 0) return null;
  if (crossoverDepthM === null || crossoverDepthM <= 0) return null;

  /*
   * The workbook leaves the crossover depth at the sentinel 1000 when
   * there is no crossover. Deeper than the string itself means the
   * whole string is upper casing.
   */
  const crossover = Math.min(crossoverDepthM, tubingBottomDepthM);

  return (
    litresPerMetre(upperCasingOdMm) * crossover +
    litresPerMetre(lowerCasingOdMm) * (tubingBottomDepthM - crossover)
  );
}

/**
 * Where the lower casing begins, read off the string itself.
 *
 * The masterfile computes this as Tubing_Instru!K23 = K32 - K28: the
 * depth to the top of the screen, less the length of the lower casing.
 * That is the depth at which the lower casing starts, which is the
 * BOTTOM of the crossover joint - everything above it is measured at
 * the upper diameter and everything below at the lower one.
 *
 * So the running total at the crossover joint is the value wanted, not
 * the running total minus that joint's own length.
 *
 * Returns null when the string has no crossover joint, which is the
 * signal to measure the whole string as one diameter.
 */
export function crossoverDepthFromIntervals(
  intervals: readonly {
    tubeTypeId: string | null;
    length: number;
    totalLength: number | null;
  }[],
  crossoverTubeTypeId: string,
): number | null {
  const joint = intervals.find(
    (interval) => interval.tubeTypeId === crossoverTubeTypeId,
  );

  if (!joint || joint.totalLength === null) return null;

  // totalLength is the running depth at the joint's bottom.
  return joint.totalLength > 0 ? joint.totalLength : null;
}

/**
 * The casing occupying a depth range, in litres.
 *
 * The string is measured in two parts: everything above the crossover
 * at the upper diameter, everything below it at the lower one. A zone
 * straddling the crossover is split between the two.
 *
 * Both diameters are OUTSIDE diameters. Passing the nominal DN instead
 * understates the casing by about a fifth - DN100 is OD113, and the
 * areas go as the square - which in turn overstates every annulus
 * measured against it.
 *
 * Note the limit: this models the two diameters the masterfile models,
 * split at one crossover. A string stepping through three or more
 * diameters is approximated by its upper and lower ends.
 */
export function casingVolumeBetween({
  topM,
  bottomM,
  upperCasingLitresPerMetre,
  lowerCasingLitresPerMetre,
  crossoverDepthM,
  casingBottomDepthM,
}: {
  topM: number;
  bottomM: number;
  upperCasingLitresPerMetre: number;
  lowerCasingLitresPerMetre: number;
  /** Where the lower casing starts. 1000 is the no-crossover sentinel. */
  crossoverDepthM: number;
  /** Actual bottom of installed casing. No casing exists below this depth. */
  casingBottomDepthM?: number | null;
}): number {
  if (bottomM <= topM) return 0;
  // Only the overlap with the installed casing string may be deducted.
  const installedBottom = casingBottomDepthM == null
    ? bottomM
    : Math.min(bottomM, casingBottomDepthM);
  if (installedBottom <= topM) return 0;
  bottomM = installedBottom;

  if (crossoverDepthM <= topM) {
    return (bottomM - topM) * lowerCasingLitresPerMetre;
  }

  if (crossoverDepthM >= bottomM) {
    return (bottomM - topM) * upperCasingLitresPerMetre;
  }

  return (
    (bottomM - crossoverDepthM) * lowerCasingLitresPerMetre +
    (crossoverDepthM - topM) * upperCasingLitresPerMetre
  );
}

/**
 * The annular volume a zone actually took, read off the caliper log.
 *
 * This is the masterfile's Completion_Instru!Q15 and friends:
 *
 *   = XLOOKUP(zoneTop,    Caliper!A:A, Caliper!D:D, NA(), -1, 1)
 *   - XLOOKUP(zoneBottom, Caliper!A:A, Caliper!D:D, NA(), -1, 1)
 *   - (zoneBottom - zoneTop) * casingLitresPerMetre
 *
 * Column D is the cumulative borehole volume measured FROM THE BOTTOM,
 * so the difference between two depths is the borehole volume of the
 * interval between them. Subtracting the casing that occupies that
 * interval leaves the annulus — the space the filling material had to
 * fill.
 *
 * It is what the Final Report divides the realised volume by to get
 * bulk density, which is why that column has been blank: without a
 * stored caliper log there was nothing to divide by.
 *
 * The XLOOKUP match mode is -1, "next smaller item", so a zone
 * boundary between two readings uses the reading above it. That is
 * reproduced here rather than interpolating, so the app and the
 * workbook agree to the digit.
 */
export function caliperZoneVolume({
  readings,
  zoneTopM,
  zoneBottomM,
  casingVolumeLitres,
}: {
  /** Must carry the cumulative-from-bottom volume, in depth order. */
  readings: readonly { depth: number; cumulativeVolume: number | null }[];
  zoneTopM: number | null;
  zoneBottomM: number | null;
  /**
   * The casing standing in this zone, in litres. A single rate times
   * the zone's height is only right for a string of one diameter;
   * `casingVolumeBetween` handles the upper/lower split.
   */
  casingVolumeLitres: number;
}): number | null {
  if (zoneTopM === null || zoneBottomM === null) return null;
  if (zoneBottomM <= zoneTopM) return null;
  if (readings.length === 0) return null;

  const cumulativeAt = (depth: number): number | null => {
    let best: number | null = null;

    // "Next smaller item": the deepest reading at or above this depth.
    for (const reading of readings) {
      if (reading.depth > depth) break;
      if (reading.cumulativeVolume !== null) best = reading.cumulativeVolume;
    }

    return best;
  };

  const atTop = cumulativeAt(zoneTopM);
  const atBottom = cumulativeAt(zoneBottomM);

  if (atTop === null || atBottom === null) return null;

  const boreholeVolume = atTop - atBottom;

  const annulus = boreholeVolume - casingVolumeLitres;

  // A negative annulus means the casing is wider than the hole, which
  // is a data problem rather than a measurement.
  return annulus > 0 ? annulus : null;
}

/**
 * The outside diameter behind a nominal size.
 *
 * DN is what a user picks and what General Info stores; OD is what the
 * pipe actually measures, and what every volume is computed from. They
 * are not the same number — DN 100 is OD 113.
 *
 * This is the masterfile's Completion_Instru!Q8:
 *
 *   =XLOOKUP(General_Info!B23,
 *            '99_Reference_Tables'!B29:B33,
 *            '99_Reference_Tables'!D29:D33, NA(), 0, 1)
 *
 * Match mode 0 is exact, so a DN with no row returns null rather than
 * the nearest size — a volume computed from a guessed diameter would be
 * worse than no volume at all.
 */
export function outsideDiameterForDn(
  nominalDn: number | null | undefined,
  tubingSizes: readonly { nominalDn: number; outsideMm: number | null }[],
): number | null {
  if (nominalDn === null || nominalDn === undefined) return null;

  const match = tubingSizes.find((size) => size.nominalDn === nominalDn);

  return match?.outsideMm ?? null;
}

/**
 * A reference diameter in millimetres.
 *
 * HG_REF_Diameter stores a value and a unit, and the drilling sizes are
 * held in inches as fractions such as "12 1/4". Lifted out of
 * CaliperPage so the Final Report measures its annulus against exactly
 * the same number the caliper page does — two copies would eventually
 * disagree.
 */
export function diameterToMm(
  diameter: { value: string; unit: string } | undefined | null,
  convertInchToMm: (value: string) => string | number,
): number | null {
  if (!diameter) return null;

  if (diameter.unit === "mm") {
    const parsed = Number(diameter.value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  const converted = Number(convertInchToMm(diameter.value));

  return Number.isFinite(converted) ? converted : null;
}
