import type {
  CaliperParameters,
  CaliperRow,
  CaliperSummary,
  LasFile,
} from "../types/caliper.types";

import {
  findCaliperCurveIndex,
  findDepthCurveIndex,
  // Explicit extension: Node's test runner resolves these modules
  // directly, with no bundler to guess at it.
} from "./lasParser.ts";

/** CaliperReading.Id is a globally unique database key, not a per-page row index. */
export function createCaliperRowId(): string {
  return crypto.randomUUID();
}

function isNullValue(value: number, nullValue: number): boolean {
  return !Number.isFinite(value) || Math.abs(value - nullValue) < 1e-9;
}

function toMillimetre(value: number, unit: string): number {
  const normalised = unit.trim().toUpperCase();

  if (normalised === "IN" || normalised === "INCH" || normalised === '"') {
    return value * 25.4;
  }

  if (normalised === "CM") {
    return value * 10;
  }

  if (normalised === "M") {
    return value * 1000;
  }

  return value;
}

/**
 * Masterfile column C:
 *   (depth - previousDepth) * PI() * POWER(caliper / 2000, 2) * 1000
 *
 * caliper is in mm, so caliper / 2000 is the radius in m and the result is litres.
 */
export function calculateStepVolume(
  depth: number | null,
  previousDepth: number | null,
  caliper: number | null,
): number | null {
  if (depth === null || previousDepth === null || caliper === null) {
    return null;
  }

  if (caliper <= 0) {
    return null;
  }

  return (depth - previousDepth) * Math.PI * Math.pow(caliper / 2000, 2) * 1000;
}

/**
 * Recomputes columns C and D for every row.
 *
 * Column D is the cumulative volume counted from the bottom of the hole:
 *   D(i) = D(i + 1) + C(i)
 */
export function recalculateRows(rows: CaliperRow[]): CaliperRow[] {
  const withStepVolume = rows.map((row, index) => {
    if (row.isSeed || index === 0) {
      return {
        ...row,
        stepVolume: null,
      };
    }

    const previousDepth = rows[index - 1]?.depth ?? null;

    return {
      ...row,
      stepVolume: calculateStepVolume(row.depth, previousDepth, row.caliper),
    };
  });

  const result = [...withStepVolume];

  let cumulative = 0;

  for (let index = result.length - 1; index >= 0; index -= 1) {
    cumulative += result[index].stepVolume ?? 0;

    result[index] = {
      ...result[index],
      cumulativeVolume: cumulative,
    };
  }

  return result;
}

/**
 * Fills NULL caliper readings with the nearest valid reading, the way the
 * masterfile does at the top and the bottom of the log.
 */
function fillNullCalipers(values: (number | null)[]): {
  filled: (number | null)[];
  isFilled: boolean[];
} {
  const validIndexes: number[] = [];

  values.forEach((value, index) => {
    if (value !== null) {
      validIndexes.push(index);
    }
  });

  if (validIndexes.length === 0) {
    return {
      filled: values,
      isFilled: values.map(() => false),
    };
  }

  const filled: (number | null)[] = [];
  const isFilled: boolean[] = [];

  let pointer = 0;

  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];

    if (value !== null) {
      filled.push(value);
      isFilled.push(false);

      continue;
    }

    while (
      pointer < validIndexes.length - 1 &&
      Math.abs(validIndexes[pointer + 1] - index) <
        Math.abs(validIndexes[pointer] - index)
    ) {
      pointer += 1;
    }

    filled.push(values[validIndexes[pointer]]);
    isFilled.push(true);
  }

  return { filled, isFilled };
}

export type BuildCaliperRowsResult = {
  rows: CaliperRow[];
  caliperCurveName: string;
  filledCount: number;
};

/**
 * Turns a parsed LAS file into the Caliper sheet layout:
 * depth ascending, NULL readings filled, and a leading seed row that only
 * provides the previous depth for the first real step.
 */
export function buildCaliperRows(las: LasFile): BuildCaliperRowsResult {
  const depthIndex = findDepthCurveIndex(las);
  const caliperIndex = findCaliperCurveIndex(las);

  if (caliperIndex < 0) {
    return {
      rows: [],
      caliperCurveName: "",
      filledCount: 0,
    };
  }

  const caliperUnit = las.curves[caliperIndex]?.unit ?? "MM";

  const readings: { depth: number; caliper: number | null }[] = [];
  // SQL stores Depth as DECIMAL(9,3) and requires Depth >= 0.
  // De-duplicate at that precision so two LAS values cannot become the
  // same database key after SQL rounding. Keep the first valid reading.
  const seenDepths = new Set<number>();

  for (const row of las.rows) {
    const depth = row[depthIndex];

    if (!Number.isFinite(depth) || depth < 0) {
      continue;
    }

    const roundedDepth = Math.round((depth + Number.EPSILON) * 1000);
    if (seenDepths.has(roundedDepth)) {
      continue;
    }
    seenDepths.add(roundedDepth);

    const rawCaliper = row[caliperIndex];

    readings.push({
      depth,
      caliper: isNullValue(rawCaliper, las.nullValue)
        ? null
        : toMillimetre(rawCaliper, caliperUnit),
    });
  }

  readings.sort((first, second) => first.depth - second.depth);

  const { filled, isFilled } = fillNullCalipers(
    readings.map((reading) => reading.caliper),
  );

  const rows: CaliperRow[] = readings.map((reading, index) => ({
    id: createCaliperRowId(),
    depth: reading.depth,
    // The seed row keeps its raw value, exactly like row 3 of the masterfile.
    caliper: index === 0 ? reading.caliper : filled[index],
    stepVolume: null,
    cumulativeVolume: null,
    isFilled: index === 0 ? false : isFilled[index],
    isSeed: index === 0,
    isEdited: false,
  }));

  return {
    rows: recalculateRows(rows),
    caliperCurveName: las.curves[caliperIndex]?.mnemonic ?? "",
    filledCount: rows.filter((row) => row.isFilled).length,
  };
}

/**
 * Masterfile H2: 1000 * POWER(diameter / 2000, 2) * PI() * final depth
 */
export function calculateTheoreticalVolume(
  bitDiameterMm: number | null,
  finalDepthM: number | null,
): number | null {
  if (
    bitDiameterMm === null ||
    finalDepthM === null ||
    bitDiameterMm <= 0 ||
    finalDepthM <= 0
  ) {
    return null;
  }

  return 1000 * Math.pow(bitDiameterMm / 2000, 2) * Math.PI * finalDepthM;
}

export function calculateSummary(
  rows: CaliperRow[],
  parameters: CaliperParameters,
): CaliperSummary {
  const totalBoreholeVolumeL = rows.length
    ? rows.reduce(
        (maximum, row) => Math.max(maximum, row.cumulativeVolume ?? 0),
        0,
      )
    : null;

  const totalCasingVolumeL = parameters.casingVolumeL;

  const totalAnnularVolumeL =
    totalBoreholeVolumeL !== null && totalCasingVolumeL !== null
      ? totalBoreholeVolumeL - totalCasingVolumeL
      : null;

  return {
    totalTheoreticalVolumeL: calculateTheoreticalVolume(
      parameters.bitDiameterMm,
      parameters.finalDepthM,
    ),
    totalBoreholeVolumeL,
    totalCasingVolumeL,
    totalAnnularVolumeL,
  };
}

export function formatNumber(
  value: number | null | undefined,
  fractionDigits = 3,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "";
  }

  return value.toFixed(fractionDigits);
}

export function toCsv(rows: CaliperRow[]): string {
  const header = [
    "Depth (m)",
    "CAL (mm)",
    "Borehole volume per CAL step (l)",
    "Cumulative from bottom (l)",
  ].join(",");

  const body = rows.map((row) =>
    [
      formatNumber(row.depth, 2),
      formatNumber(row.caliper, 3),
      formatNumber(row.stepVolume, 6),
      formatNumber(row.cumulativeVolume, 6),
    ].join(","),
  );

  return [header, ...body].join("\n");
}
