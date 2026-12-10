import { test } from "node:test";
import assert from "node:assert/strict";
import {
  requestedDrillingDepth,
  tubingDepthExceedsInstruction,
} from "./instructionDepth.ts";

test("uses the planned instruction depth, never the realised collar depth", () => {
  assert.equal(requestedDrillingDepth({ finalDepthInstruction: 80 }), 80);
  assert.equal(requestedDrillingDepth({ finalDepthInstruction: null }), null);
  assert.equal(requestedDrillingDepth({}), null);
  assert.equal(requestedDrillingDepth(null), null);
});

test("zero is not silently converted to a missing depth", () => {
  assert.equal(requestedDrillingDepth({ finalDepthInstruction: 0 }), 0);
});

test("an invalid instruction value does not turn into a guessed depth", () => {
  assert.equal(requestedDrillingDepth({ finalDepthInstruction: NaN }), null);
});

test("tubing bottom checks use the planned drilling depth", () => {
  assert.equal(tubingDepthExceedsInstruction(79, 80), false);
  assert.equal(tubingDepthExceedsInstruction(80, 80), false);
  assert.equal(tubingDepthExceedsInstruction(81, 80), true);
});

test("missing depth does not invent a validation limit", () => {
  assert.equal(tubingDepthExceedsInstruction(80, null), false);
  assert.equal(tubingDepthExceedsInstruction(null, 80), false);
});
