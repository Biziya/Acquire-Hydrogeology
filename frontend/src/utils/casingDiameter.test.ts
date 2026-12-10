import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CASING_OD_BY_DN,
  formatCasingDiameter,
  resolveCasingOdMm,
} from "./casingDiameter.ts";

/* ------------------------------------------------------------------ */
/* The outside diameter, which the geometry uses                       */
/* ------------------------------------------------------------------ */

test("a recorded outside diameter is used as it stands", () => {
  assert.equal(resolveCasingOdMm(100, 110), 110);
});

test("a nominal size with no recorded OD is converted through the table", () => {
  assert.equal(resolveCasingOdMm(100, null), 113);
  assert.equal(resolveCasingOdMm(125, null), 140);
  assert.equal(resolveCasingOdMm(150, null), 160);
});

test("a nominal size the table has no row for yields no OD", () => {
  // DN 200 is a real order; the table simply does not cover it.
  assert.equal(resolveCasingOdMm(200, null), null);
});

test("nothing recorded yields null, not zero", () => {
  /*
   * A 0 here would draw a casing with no wall and report 0 L/m as
   * though somebody had measured it.
   */
  assert.equal(resolveCasingOdMm(null, null), null);
  assert.equal(resolveCasingOdMm(undefined, undefined), null);
});

test("a zero is read as absent for a diameter", () => {
  /*
   * Unlike a depth, where 0 is ground level and a real reading, there
   * is no DN 0 and no casing 0 mm across. Older rows were defaulted
   * to 0 rather than left empty.
   */
  assert.equal(resolveCasingOdMm(0, 0), null);
  assert.equal(resolveCasingOdMm(100, 0), 113);
  assert.equal(resolveCasingOdMm(0, 113), 113);
});

/* ------------------------------------------------------------------ */
/* The label, which the sheet prints                                   */
/* ------------------------------------------------------------------ */

test("both sizes known prints the nominal size with the OD beside it", () => {
  assert.equal(formatCasingDiameter(100, null), "DN 100 (113 mm)");
  assert.equal(formatCasingDiameter(125, 140), "DN 125 (140 mm)");
});

test("the recorded OD is shown even where it differs from the table", () => {
  // The table is a fallback, not an override of what was measured.
  assert.equal(formatCasingDiameter(100, 110), "DN 100 (110 mm)");
});

test("a nominal size off the table is still printed, without millimetres", () => {
  assert.equal(formatCasingDiameter(200, null), "DN 200");
});

test("an OD with no nominal size is tagged as an OD", () => {
  /*
   * Without the tag there is no way to tell 113 is an outside
   * diameter and not a nominal one, which is the whole confusion this
   * is meant to clear up.
   */
  assert.equal(formatCasingDiameter(null, 113), "OD 113 mm");
  assert.equal(formatCasingDiameter(0, 113), "OD 113 mm");
});

test("nothing recorded prints blank, not 0 mm", () => {
  assert.equal(formatCasingDiameter(null, null), "");
  assert.equal(formatCasingDiameter(undefined, undefined), "");
  assert.equal(formatCasingDiameter(0, 0), "");
});

test("the label never claims a conversion the table cannot make", () => {
  // Every DN in the table converts; none outside it does.
  for (const dn of Object.keys(CASING_OD_BY_DN).map(Number)) {
    assert.match(formatCasingDiameter(dn, null), /^DN \d+ \(\d+ mm\)$/);
  }

  assert.equal(formatCasingDiameter(175, null), "DN 175");
});

test("actual reference OD wins over a different hardcoded diameter", () => {
  const sizes = [{ nominalDn: 100, outsideMm: 114 }];
  assert.equal(resolveCasingOdMm(100, null, sizes), 114);
  assert.equal(resolveCasingOdMm(100, 116, sizes), 116);
  assert.equal(formatCasingDiameter(100, null, sizes), "DN 100 (114 mm)");
});

test("a missing reference OD never uses inside, nominal, or hardcoded fallback", () => {
  const sizes = [{ nominalDn: 100, outsideMm: null }];
  assert.equal(resolveCasingOdMm(100, null, sizes), null);
  assert.equal(resolveCasingOdMm(100, null, []), null);
  assert.equal(formatCasingDiameter(100, null, sizes), "DN 100");
});
