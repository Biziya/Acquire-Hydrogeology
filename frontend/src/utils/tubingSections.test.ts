import { test } from "node:test";
import assert from "node:assert/strict";

import {
  isReducer,
  showsTopReducerDepth,
  maxTubingDepth,
  topDepths,
  tubingSectionTotals,
} from "./tubingSections.ts";

import type { CasingEquipment } from "#shared/types/common.types.ts";
import type { TubingInterval } from "../types/tubingInstruction.types";

/*
 * Case types as HG_REF_CasingEquipment carries them. Crossover is the
 * reducer; it is what divides the upper string in two.
 */
const EQUIPMENT = [
  { id: "up", caseType: "UpperCasing" },
  { id: "xo", caseType: "Crossover" },
  { id: "low", caseType: "LowerCasing" },
  { id: "scr", caseType: "Screen" },
  { id: "cap", caseType: "BottomCap" },
] as unknown as CasingEquipment[];

function row(
  sequence: number,
  tubeTypeId: string,
  length: number,
): TubingInterval {
  return { id: `r${sequence}`, sequence, tubeTypeId, length } as TubingInterval;
}

/*
 * A producer, bottom first: cap, bottom tubing, screens, lower upper
 * tubing, the reducer, then upper tubing above it. 60 m in total.
 */
const PRODUCER = [
  row(1, "cap", 0.5),
  row(2, "low", 4.5),
  row(3, "scr", 12),
  row(4, "low", 8),
  row(5, "xo", 1),
  row(6, "up", 34),
];

test("a crossover is the reducer; nothing else is", () => {
  assert.equal(isReducer(row(1, "xo", 1), EQUIPMENT), true);
  assert.equal(isReducer(row(1, "up", 1), EQUIPMENT), false);
  assert.equal(isReducer(row(1, "scr", 1), EQUIPMENT), false);
});

/* ------------------------------------------------------------------ */
/* Section totals                                                      */
/* ------------------------------------------------------------------ */

test("each section totals its own pipe, caps included", () => {
  const totals = tubingSectionTotals(PRODUCER, EQUIPMENT);

  assert.equal(totals.screensM, 12);
  // 4.5 m of pipe plus the 0.5 m bottom cap run with it.
  assert.equal(totals.bottomTubingM, 5);
  assert.equal(totals.upperBelowReducerM, 8);
  assert.equal(totals.upperAboveReducerM, 34);
});

test("a cap falls to the section it sits in", () => {
  /*
   * Unlike the reducer, a cap has a definite place in the string: the
   * bottom cap is run with the bottom tubing and a head cap with the
   * top. Its position in the sequence decides, exactly as for pipe.
   */
  const withHeadCap = [...PRODUCER, row(7, "head", 0.3)];

  const equipment = [
    ...EQUIPMENT,
    { id: "head", caseType: "HeadCap" },
  ] as unknown as CasingEquipment[];

  const totals = tubingSectionTotals(withHeadCap, equipment);

  assert.equal(totals.upperAboveReducerM, 34.3);
  assert.equal(totals.bottomTubingM, 5);
});

test("the sections plus the reducers come to the whole string", () => {
  /*
   * The reducer on its own line is what makes this add up. Folded
   * into either upper section it would make that section longer than
   * the pipe actually run there; left out altogether it left an
   * unexplained gap.
   */
  const totals = tubingSectionTotals(PRODUCER, EQUIPMENT);

  assert.equal(
    totals.screensM +
      totals.bottomTubingM +
      totals.upperBelowReducerM +
      totals.upperAboveReducerM +
      totals.reducerM,
    totals.totalStringM,
  );
});

test("every reducer is totalled, not just the top one", () => {
  const twoReducers = [
    row(1, "scr", 10),
    row(2, "xo", 1),
    row(3, "up", 10),
    row(4, "xo", 1.5),
    row(5, "up", 20),
  ];

  assert.equal(tubingSectionTotals(twoReducers, EQUIPMENT).reducerM, 2.5);
});

test("a string with no reducer totals none", () => {
  const injector = [row(1, "scr", 10), row(2, "up", 20)];

  assert.equal(tubingSectionTotals(injector, EQUIPMENT).reducerM, 0);
});

test("the reducer belongs to no pipe section", () => {
  /*
   * It sits astride the boundary between the two upper sections, so
   * putting it on either side would make that section longer than the
   * pipe actually run there. The sections therefore fall short of the
   * string by exactly the reducer's own length.
   */
  const totals = tubingSectionTotals(PRODUCER, EQUIPMENT);

  const sections =
    totals.screensM +
    totals.bottomTubingM +
    totals.upperBelowReducerM +
    totals.upperAboveReducerM;

  assert.equal(totals.totalStringM, 60);
  assert.equal(sections, 59);
  assert.equal(totals.reducerM, 1);
});

/* ------------------------------------------------------------------ */
/* Whose sheet shows the top reducer depth                             */
/* ------------------------------------------------------------------ */

test("a producer shows it", () => {
  // A producer steps, so the depth is where the well divides.
  assert.equal(showsTopReducerDepth("Producer", true), true);
  assert.equal(showsTopReducerDepth("Producer - deep", true), true);
});

test("an injector does not, even with a reducer recorded", () => {
  /*
   * One diameter throughout, so there is no division to report. A
   * reducer row on an injector is a mistake in the record, not a
   * depth worth printing.
   */
  assert.equal(showsTopReducerDepth("Injector", true), false);
  assert.equal(showsTopReducerDepth("Injector (test)", false), false);
});

test("with no purpose recorded, the string itself decides", () => {
  /*
   * Hiding a real measurement because a free-text field is blank
   * helps nobody.
   */
  assert.equal(showsTopReducerDepth(null, true), true);
  assert.equal(showsTopReducerDepth(null, false), false);
  assert.equal(showsTopReducerDepth("", true), true);
  assert.equal(showsTopReducerDepth("Monitoring", true), true);
  assert.equal(showsTopReducerDepth("Monitoring", false), false);
});

test("a centraliser is not counted, being a clamp around counted pipe", () => {
  // Adding it would count the same metre of hole twice.
  const withCentraliser = [...PRODUCER, row(7, "cen", 2)];

  const equipment = [
    ...EQUIPMENT,
    { id: "cen", caseType: "Centraliser" },
  ] as unknown as CasingEquipment[];

  const totals = tubingSectionTotals(withCentraliser, equipment);

  assert.equal(totals.upperAboveReducerM, 34);
});

test("an injector has no reducer, so nothing is above one", () => {
  /*
   * One diameter throughout. The upper run is a single section and
   * the depth to the top reducer is absent, not zero.
   */
  const injector = [
    row(1, "cap", 0.5),
    row(2, "scr", 10),
    row(3, "up", 29.5),
  ];

  const totals = tubingSectionTotals(injector, EQUIPMENT);

  assert.equal(totals.upperAboveReducerM, 0);
  assert.equal(totals.upperBelowReducerM, 29.5);
  // The bottom cap is run with the bottom of the string.
  assert.equal(totals.bottomTubingM, 0.5);
  assert.equal(totals.topReducerDepthM, null);
});

test("the shallowest crossover is the top reducer", () => {
  // A string may carry more than one; the dividing one is the highest.
  const twoReducers = [
    row(1, "scr", 10),
    row(2, "low", 5),
    row(3, "xo", 1),
    row(4, "up", 10),
    row(5, "xo", 1),
    row(6, "up", 20),
  ];

  const totals = tubingSectionTotals(twoReducers, EQUIPMENT);

  // 47 m string; the top reducer's top is 20 m down.
  assert.equal(totals.topReducerDepthM, 20);
  assert.equal(totals.upperAboveReducerM, 20);
});

test("an empty string totals nothing and has no reducer", () => {
  const totals = tubingSectionTotals([], EQUIPMENT);

  assert.equal(totals.totalStringM, 0);
  assert.equal(totals.screensM, 0);
  assert.equal(totals.topReducerDepthM, null);
});

test("sequence order is used, not list order", () => {
  /*
   * The editor keeps its rows shallowest-first for display, so the
   * array arrives reversed. Reading it as given would put the reducer
   * at the wrong end.
   */
  const reversed = [...PRODUCER].reverse();

  assert.deepEqual(
    tubingSectionTotals(reversed, EQUIPMENT),
    tubingSectionTotals(PRODUCER, EQUIPMENT),
  );
});

test("the caller's array is never reordered", () => {
  const rows = [...PRODUCER].reverse();
  const before = rows.map((r) => r.sequence);

  tubingSectionTotals(rows, EQUIPMENT);

  assert.deepEqual(rows.map((r) => r.sequence), before);
});

test("an unrecognised tube type counts as no pipe at all", () => {
  /*
   * Rather than silently joining a section. An interval whose
   * equipment row has gone is a data problem, and quietly adding its
   * length to the upper string would hide it.
   */
  const withUnknown = [...PRODUCER, row(7, "gone", 100)];

  const totals = tubingSectionTotals(withUnknown, EQUIPMENT);

  assert.equal(totals.upperAboveReducerM, 34);
  // It still counts towards the string's own length, which it is part of.
  assert.equal(totals.totalStringM, 160);
});

/* ------------------------------------------------------------------ */
/* Depths                                                              */
/* ------------------------------------------------------------------ */

test("top depths are measured down from the surface", () => {
  // 60 m string: the deepest interval's top is 59.5 m down.
  const depths = topDepths(PRODUCER);

  assert.equal(depths[0], 59.5);
  assert.equal(depths[5], 0);
});

test("the top reducer's depth is the depth of its top edge", () => {
  // 34 m of upper tubing above it, so its top is 34 m down.
  assert.equal(tubingSectionTotals(PRODUCER, EQUIPMENT).topReducerDepthM, 34);
});

test("max depth prefers the recorded bottom depth", () => {
  /*
   * A measurement beats the string's own length: they differ by
   * whatever stands above ground.
   */
  assert.equal(maxTubingDepth(PRODUCER, 58), 58);
});

test("max depth falls back to the string's length", () => {
  assert.equal(maxTubingDepth(PRODUCER, null), 60);
  assert.equal(maxTubingDepth(PRODUCER, undefined), 60);
  assert.equal(maxTubingDepth(PRODUCER, 0), 60);
});

test("a string of nothing has no max depth, rather than zero", () => {
  // Nobody measured it; that is not the same as a depth of 0.
  assert.equal(maxTubingDepth([], null), null);
  assert.equal(maxTubingDepth([], 0), null);
});

/* ------------------------------------------------------------------ */
/* A string screened across two aquifers                               */
/* ------------------------------------------------------------------ */

/*
 * The editor used to allow exactly one screened row. A well screened
 * across two aquifers, with blank casing between them, could not be
 * recorded. Nothing below the editor assumed one screen - these pin
 * that, so the restriction cannot creep back in unnoticed.
 */
const TWO_SCREENS = [
  row(1, "cap", 0.5),
  row(2, "low", 4.5),
  row(3, "scr", 12), // lower screen
  row(4, "low", 18), // blank between the two aquifers
  row(5, "scr", 6), // upper screen
  row(6, "low", 8),
  row(7, "xo", 1),
  row(8, "up", 30),
];

test("both screened sections count towards the screen total", () => {
  const totals = tubingSectionTotals(TWO_SCREENS, EQUIPMENT);

  assert.equal(totals.screensM, 18);
});

test("the blank casing between two screens is not counted as screen", () => {
  /*
   * 18 m of plain pipe sits between the two aquifers. It is upper
   * tubing below the reducer, not screen - the distinction matters,
   * because the screen total is what gets ordered.
   */
  const totals = tubingSectionTotals(TWO_SCREENS, EQUIPMENT);

  assert.equal(totals.screensM, 18);
  assert.equal(totals.upperBelowReducerM, 26);
});

test("bottom tubing is what sits below the DEEPEST screen", () => {
  // Not below the shallowest, which would swallow the blank section.
  const totals = tubingSectionTotals(TWO_SCREENS, EQUIPMENT);

  assert.equal(totals.bottomTubingM, 5);
});

test("the sections still come to the whole string with two screens", () => {
  const totals = tubingSectionTotals(TWO_SCREENS, EQUIPMENT);

  assert.equal(
    totals.screensM +
      totals.bottomTubingM +
      totals.upperBelowReducerM +
      totals.upperAboveReducerM +
      totals.reducerM,
    totals.totalStringM,
  );
});

test("the reducer is still found above two screens", () => {
  assert.equal(tubingSectionTotals(TWO_SCREENS, EQUIPMENT).topReducerDepthM, 30);
});
