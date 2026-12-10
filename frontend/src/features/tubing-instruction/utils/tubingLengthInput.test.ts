import { test } from "node:test";
import assert from "node:assert/strict";

import {
  lengthAfterTubeTypeChange,
  usesFreeLength,
} from "./tubingLengthInput.ts";

const PVC = [3, 5.73];

test("only the reducer takes a typed length", () => {
  assert.equal(usesFreeLength("wideCasing"), true);

  for (const shape of ["casing", "screen", "bottomCap", "headCap"] as const) {
    assert.equal(usesFreeLength(shape), false);
  }
});

test("becoming a reducer keeps whatever length was there", () => {
  /*
   * There is no sensible default for a reducer. The list-based default
   * put 5.73 m - the longest PVC joint - against a fitting usually
   * under a metre.
   */
  assert.equal(lengthAfterTubeTypeChange(0.45, "wideCasing", PVC, 5.73), 0.45);
  assert.equal(lengthAfterTubeTypeChange(5.73, "wideCasing", PVC, 5.73), 5.73);
});

test("a stock joint keeps its length when the new list offers it", () => {
  assert.equal(lengthAfterTubeTypeChange(3, "casing", PVC, 5.73), 3);
});

test("a stock joint takes the default when the list does not offer it", () => {
  // 0.45 was a reducer's length; it is not a PVC joint.
  assert.equal(lengthAfterTubeTypeChange(0.45, "casing", PVC, 5.73), 5.73);
});
