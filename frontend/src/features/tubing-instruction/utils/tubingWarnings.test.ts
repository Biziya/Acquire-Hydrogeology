import { test } from "node:test";
import assert from "node:assert/strict";
import {
  aboveGroundDepth, bottomClearance,
  isAboveGroundOutsideRange, isBottomClearanceBelowMinimum,
} from "./tubingWarnings.ts";

test("valid above-ground range boundaries are inclusive", () => {
  assert.equal(isAboveGroundOutsideRange(-1), false);
  assert.equal(isAboveGroundOutsideRange(-0.3), false);
  assert.equal(isAboveGroundOutsideRange(-1.2), true);
  assert.equal(isAboveGroundOutsideRange(-0.2), true);
  assert.ok(Math.abs((aboveGroundDepth(170.55, 170) ?? 0) + 0.55) < 1e-8);
});
test("missing values stay missing", () => {
  assert.equal(aboveGroundDepth(0, 170), null);
  assert.equal(aboveGroundDepth(100, null), null);
  assert.equal(bottomClearance(null, 100), null);
  assert.equal(isAboveGroundOutsideRange(null), false);
  assert.equal(isBottomClearanceBelowMinimum(null), false);
});
test("3 m threshold warns on 170/170 without blocking valid drawing geometry", () => {
  assert.equal(isBottomClearanceBelowMinimum(bottomClearance(170, 167)), false);
  assert.equal(isBottomClearanceBelowMinimum(bottomClearance(170, 169)), true);
  assert.equal(isBottomClearanceBelowMinimum(bottomClearance(170, 170)), true);
  assert.equal(isBottomClearanceBelowMinimum(bottomClearance(170, 160)), false);
});
