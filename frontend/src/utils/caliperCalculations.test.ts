// Characterization tests: they pin today's behaviour ahead of a refactor.
// Expected values were captured by running the current code, not derived
// from what the code "should" do.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildCaliperRows,
  calculateStepVolume,
  calculateSummary,
  calculateTheoreticalVolume,
  createCaliperRowId,
  formatNumber,
  recalculateRows,
  toCsv,
  type BuildCaliperRowsResult,
} from "./caliperCalculations.ts";
import { parseLas } from "./lasParser.ts";
import type { CaliperRow, LasFile } from "../types/caliper.types.ts";

const row = (
  depth: number | null,
  caliper: number | null,
  extra: Partial<CaliperRow> = {},
): CaliperRow => ({
  id: "x",
  depth,
  caliper,
  stepVolume: 999,
  cumulativeVolume: 999,
  isFilled: false,
  isSeed: false,
  isEdited: false,
  ...extra,
});

const las = (curves: [string, string][], rows: number[][]): LasFile => ({
  version: "",
  isWrapped: false,
  nullValue: -999.25,
  well: [],
  curves: curves.map(([mnemonic, unit], columnIndex) => ({
    mnemonic,
    unit,
    description: "",
    columnIndex,
  })),
  rows,
});

/** Row ids are random; check them separately and compare the rest. */
function withoutIds(result: BuildCaliperRowsResult) {
  for (const r of result.rows) assert.equal(typeof r.id, "string");
  return { ...result, rows: result.rows.map(({ id: _id, ...rest }) => rest) };
}

const base = { stepVolume: null, isEdited: false };

test("createCaliperRowId: returns a UUID", () => {
  assert.match(createCaliperRowId(), /^[0-9a-f-]{36}$/);
  assert.notEqual(createCaliperRowId(), createCaliperRowId());
});

test("calculateStepVolume: litres for a depth step", () => {
  assert.equal(calculateStepVolume(10, 9, 200), 31.415926535897935);
  assert.equal(calculateStepVolume(10.5, 10, 152.4), 9.12073462375496);
  // Depth going up gives a negative volume.
  assert.equal(calculateStepVolume(9, 10, 100), -7.853981633974484);
});

test("calculateStepVolume: null for missing values or non-positive caliper", () => {
  assert.equal(calculateStepVolume(null, 9, 200), null);
  assert.equal(calculateStepVolume(10, null, 200), null);
  assert.equal(calculateStepVolume(10, 9, null), null);
  assert.equal(calculateStepVolume(10, 9, 0), null);
  assert.equal(calculateStepVolume(10, 9, -5), null);
});

test("recalculateRows: empty", () => {
  assert.deepEqual(recalculateRows([]), []);
});

test("recalculateRows: seed row has no step, cumulative counted from bottom", () => {
  const result = recalculateRows([
    row(10, 100, { isSeed: true }),
    row(11, 100),
    row(12, 200),
    row(13, null),
  ]);
  assert.deepEqual(result, [
    row(10, 100, { isSeed: true, stepVolume: null, cumulativeVolume: 39.269908169872416 }),
    row(11, 100, { stepVolume: 7.853981633974484, cumulativeVolume: 39.269908169872416 }),
    row(12, 200, { stepVolume: 31.415926535897935, cumulativeVolume: 31.415926535897935 }),
    row(13, null, { stepVolume: null, cumulativeVolume: 0 }),
  ]);
});

test("recalculateRows: first row, a mid seed row and null depths all yield no step", () => {
  const result = recalculateRows([
    row(10, 100),
    row(11, 100, { isSeed: true }),
    row(null, 100),
    row(13, 100),
  ]);
  assert.deepEqual(
    result.map((r) => [r.stepVolume, r.cumulativeVolume]),
    [
      [null, 0],
      [null, 0],
      [null, 0],
      [null, 0],
    ],
  );
});

test("buildCaliperRows: parsed LAS with a NULL reading filled from its neighbour", () => {
  const text = [
    "~W",
    " NULL. -999.25 :",
    "~C",
    " DEPT.M :",
    " CAL.MM :",
    " GR.GAPI :",
    "~A",
    "159.0 120.5 55",
    "159.5 -999.25 60",
    "160.0 121.0 abc",
    "160.5 122",
  ].join("\n");
  assert.deepEqual(withoutIds(buildCaliperRows(parseLas(text))), {
    rows: [
      { ...base, depth: 159, caliper: 120.5, cumulativeVolume: 17.296529228190728, isFilled: false, isSeed: true },
      { depth: 159.5, caliper: 120.5, stepVolume: 5.7020888410358985, cumulativeVolume: 17.296529228190728, isFilled: true, isSeed: false, isEdited: false },
      { depth: 160, caliper: 121, stepVolume: 5.74950725515102, cumulativeVolume: 11.59444038715483, isFilled: false, isSeed: false, isEdited: false },
      { depth: 160.5, caliper: 122, stepVolume: 5.84493313200381, cumulativeVolume: 5.84493313200381, isFilled: false, isSeed: false, isEdited: false },
    ],
    caliperCurveName: "CAL",
    filledCount: 1,
  });
});

test("buildCaliperRows: wrapped LAS in inches, custom NULL, partial trailing row", () => {
  const text = [
    "~V", " WRAP. YES :",
    "~W", " NULL. -9999 :",
    "~C", " DEPT.M :", " CAL.IN :", " GR. :",
    "~A", "10.0", "5.0 30", "11.0 -9999", "40", "12.0",
  ].join("\n");
  assert.deepEqual(withoutIds(buildCaliperRows(parseLas(text))), {
    rows: [
      { ...base, depth: 10, caliper: 127, cumulativeVolume: 25.33537395487489, isFilled: false, isSeed: true },
      { depth: 11, caliper: 127, stepVolume: 12.667686977437445, cumulativeVolume: 25.33537395487489, isFilled: true, isSeed: false, isEdited: false },
      { depth: 12, caliper: 127, stepVolume: 12.667686977437445, cumulativeVolume: 12.667686977437445, isFilled: true, isSeed: false, isEdited: false },
    ],
    caliperCurveName: "CAL",
    filledCount: 2,
  });
});

test("buildCaliperRows: no caliper curve", () => {
  assert.deepEqual(buildCaliperRows(las([["DEPT", "M"], ["GR", ""]], [[1, 2]])), {
    rows: [],
    caliperCurveName: "",
    filledCount: 0,
  });
});

test("buildCaliperRows: unsorted, duplicate (3 dp), negative and NaN depths, cm unit", () => {
  const input = las(
    [["DEPT", "M"], ["CALI", "cm"]],
    [
      [12, -999.25],
      [10, -999.25],
      [11, 15],
      [11.0004, 16],
      [-1, 10],
      [Number.NaN, 10],
      [13, Number.NaN],
      [14, -999.25],
      [15, 20],
    ],
  );
  assert.deepEqual(withoutIds(buildCaliperRows(input)), {
    rows: [
      { ...base, depth: 10, caliper: null, cumulativeVolume: 115.84622910112363, isFilled: false, isSeed: true },
      { depth: 11, caliper: 150, stepVolume: 17.671458676442587, cumulativeVolume: 115.84622910112363, isFilled: false, isSeed: false, isEdited: false },
      { depth: 12, caliper: 150, stepVolume: 17.671458676442587, cumulativeVolume: 98.17477042468104, isFilled: true, isSeed: false, isEdited: false },
      // Equidistant between 11 and 15: the shallower reading wins.
      { depth: 13, caliper: 150, stepVolume: 17.671458676442587, cumulativeVolume: 80.50331174823846, isFilled: true, isSeed: false, isEdited: false },
      { depth: 14, caliper: 200, stepVolume: 31.415926535897935, cumulativeVolume: 62.83185307179587, isFilled: true, isSeed: false, isEdited: false },
      { depth: 15, caliper: 200, stepVolume: 31.415926535897935, cumulativeVolume: 31.415926535897935, isFilled: false, isSeed: false, isEdited: false },
    ],
    caliperCurveName: "CALI",
    filledCount: 3,
  });
});

test("buildCaliperRows: all readings NULL are left null and not counted as filled", () => {
  const input = las([["DEPT", "M"], ["CAL", "MM"]], [[1, -999.25], [2, -999.25]]);
  assert.deepEqual(withoutIds(buildCaliperRows(input)), {
    rows: [
      { ...base, depth: 1, caliper: null, cumulativeVolume: 0, isFilled: false, isSeed: true },
      { ...base, depth: 2, caliper: null, cumulativeVolume: 0, isFilled: false, isSeed: false },
    ],
    caliperCurveName: "CAL",
    filledCount: 0,
  });
});

test("buildCaliperRows: unit conversion to mm", () => {
  const caliperFor = (unit: string) =>
    buildCaliperRows(las([["DEPT", "M"], ["CAL", unit]], [[1, 2], [2, 2]])).rows[1].caliper;
  assert.deepEqual(
    ["IN", "inch", '"', "CM", "M", "MM", "", "FT"].map(caliperFor),
    [50.8, 50.8, 50.8, 20, 2000, 2, 2, 2],
  );
});

test("calculateTheoreticalVolume", () => {
  assert.equal(calculateTheoreticalVolume(152.4, 100), 1824.146924750992);
  assert.equal(calculateTheoreticalVolume(null, 100), null);
  assert.equal(calculateTheoreticalVolume(152, null), null);
  assert.equal(calculateTheoreticalVolume(0, 100), null);
  assert.equal(calculateTheoreticalVolume(150, -1), null);
});

test("calculateSummary: no rows, no parameters", () => {
  assert.deepEqual(
    calculateSummary([], { bitDiameterMm: null, finalDepthM: null, casingVolumeL: null }),
    {
      totalTheoreticalVolumeL: null,
      totalBoreholeVolumeL: null,
      totalCasingVolumeL: null,
      totalAnnularVolumeL: null,
    },
  );
});

test("calculateSummary: borehole volume is the max cumulative volume", () => {
  const rows = [
    row(1, 1, { cumulativeVolume: 50 }),
    row(2, 1, { cumulativeVolume: null }),
    row(3, 1, { cumulativeVolume: 20 }),
  ];
  assert.deepEqual(
    calculateSummary(rows, { bitDiameterMm: 200, finalDepthM: 10, casingVolumeL: 30 }),
    {
      totalTheoreticalVolumeL: 314.1592653589794,
      totalBoreholeVolumeL: 50,
      totalCasingVolumeL: 30,
      totalAnnularVolumeL: 20,
    },
  );
});

test("calculateSummary: negative cumulative floors at 0; no casing means no annulus", () => {
  assert.deepEqual(
    calculateSummary([row(1, 1, { cumulativeVolume: -5 })], {
      bitDiameterMm: 200,
      finalDepthM: 10,
      casingVolumeL: null,
    }),
    {
      totalTheoreticalVolumeL: 314.1592653589794,
      totalBoreholeVolumeL: 0,
      totalCasingVolumeL: null,
      totalAnnularVolumeL: null,
    },
  );
});

test("formatNumber: toFixed with default 3 digits, empty for non-finite", () => {
  assert.equal(formatNumber(1.23456), "1.235");
  assert.equal(formatNumber(1.23456, 1), "1.2");
  assert.equal(formatNumber(2.5, 0), "3");
  assert.equal(formatNumber(1.005, 2), "1.00");
  assert.equal(formatNumber(null), "");
  assert.equal(formatNumber(undefined), "");
  assert.equal(formatNumber(Number.NaN), "");
  assert.equal(formatNumber(Number.NEGATIVE_INFINITY), "");
});

test("toCsv: header only for no rows", () => {
  assert.equal(
    toCsv([]),
    "Depth (m),CAL (mm),Borehole volume per CAL step (l),Cumulative from bottom (l)",
  );
});

test("toCsv: rows with nulls and NaN become empty cells", () => {
  assert.equal(
    toCsv([
      row(159, 120.5, { stepVolume: null, cumulativeVolume: 5.5 }),
      row(159.5, null, { stepVolume: 1.23456789, cumulativeVolume: Number.NaN }),
    ]),
    "Depth (m),CAL (mm),Borehole volume per CAL step (l),Cumulative from bottom (l)\n" +
      "159.00,120.500,,5.500000\n" +
      "159.50,,1.234568,",
  );
});
