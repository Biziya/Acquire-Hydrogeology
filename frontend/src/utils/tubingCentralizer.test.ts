import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canPlaceCentralizer,
  centralizerAfterTypeChange,
} from "./tubingCentralizer.ts";

test("a centraliser may be placed on casing or screen", () => {
  assert.equal(canPlaceCentralizer("casing"), true);
  assert.equal(canPlaceCentralizer("wideCasing"), true);
  assert.equal(canPlaceCentralizer("screen"), true);
  for (const shape of ["centraliser", "bottomCap", "headCap", "unknown"] as const) {
    assert.equal(canPlaceCentralizer(shape), false);
  }
});

test("a selected centraliser stays selected when casing changes to screen", () => {
  assert.equal(centralizerAfterTypeChange(true, "screen"), true);
  assert.equal(centralizerAfterTypeChange(true, "casing"), true);
  assert.equal(centralizerAfterTypeChange(true, "wideCasing"), true);
});

test("unselected remains unselected: screen proximity never adds a centraliser", () => {
  assert.equal(centralizerAfterTypeChange(false, "screen"), false);
  assert.equal(centralizerAfterTypeChange(false, "casing"), false);
});

test("moving a selected joint to an incompatible fitting clears the hidden selection", () => {
  assert.equal(centralizerAfterTypeChange(true, "bottomCap"), false);
  assert.equal(centralizerAfterTypeChange(true, "unknown"), false);
});
