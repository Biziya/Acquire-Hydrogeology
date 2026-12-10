import { test } from "node:test";
import assert from "node:assert/strict";

import {
  createSafeDepthScale,
  isDrawable,
  validateIntervals,
} from "./intervalValidation.ts";

const layer = (
  id: string,
  fromDepth: number | null,
  toDepth: number | null,
  label?: string,
) => ({ id, fromDepth, toDepth, label });

test("a well-formed log passes", () => {
  const result = validateIntervals([
    layer("a", 0, 10, "Clay"),
    layer("b", 10, 25, "Sand"),
  ]);

  assert.equal(result.isClean, true);
  assert.equal(result.canSave, true);
});

test("a reversed interval blocks the save (TC-DRIL-310)", () => {
  const result = validateIntervals([layer("a", 20, 10)]);

  assert.equal(result.canSave, false);
  assert.match(result.issues[0].message, /From depth must be shallower/i);
});

test("a zero-thickness interval blocks the save (TC-DRIL-311)", () => {
  // The database allows From = To, so this only fails on screen.
  const result = validateIntervals([layer("a", 15, 15)]);

  assert.equal(result.canSave, false);
  assert.match(result.issues[0].message, /depth range/i);
});

test("one depth filled and the other blank blocks the save (TC-DRIL-312)", () => {
  const onlyFrom = validateIntervals([layer("a", 5, null)]);
  const onlyTo = validateIntervals([layer("b", null, 5)]);

  assert.equal(onlyFrom.canSave, false);
  assert.equal(onlyTo.canSave, false);
  assert.match(onlyFrom.issues[0].message, /To depth/i);
  assert.match(onlyTo.issues[0].message, /From depth/i);
});

test("an entirely empty interval asks for both depths", () => {
  const result = validateIntervals([layer("a", null, null)]);

  assert.equal(result.canSave, false);
  assert.equal(result.issues.length, 1);
});

test("a negative depth is rejected", () => {
  const result = validateIntervals([layer("a", -5, 10)]);

  assert.equal(result.canSave, false);
});

test("an interval past the final depth is reported", () => {
  const result = validateIntervals([layer("a", 0, 150)], { maxDepth: 120 });

  assert.equal(result.canSave, false);
  assert.match(result.issues[0].message, /120/);
});

test("no final depth means the limit is simply not enforced (TC-DRIL-508)", () => {
  const blank = validateIntervals([layer("a", 0, 150)], { maxDepth: null });
  const zero = validateIntervals([layer("b", 0, 150)], { maxDepth: 0 });

  assert.equal(blank.canSave, true);
  assert.equal(zero.canSave, true);
});

test("overlaps warn by default and still allow the save (TC-DRIL-313)", () => {
  const result = validateIntervals([
    layer("a", 0, 20, "Clay"),
    layer("b", 10, 30, "Sand"),
  ]);

  assert.equal(result.canSave, true);
  assert.equal(result.isClean, false);
  assert.equal(
    result.issues.every((issue) => issue.severity === "warning"),
    true,
  );
});

test("an overlap names both layers and the depths it covers", () => {
  const result = validateIntervals([
    layer("a", 0, 20, "Clay"),
    layer("b", 10, 30, "Sand"),
  ]);

  const onClay = result.issuesById.get("a") ?? [];
  const onSand = result.issuesById.get("b") ?? [];

  assert.match(onClay[0].message, /Sand/);
  assert.match(onSand[0].message, /Clay/);
  assert.match(onClay[0].message, /10 and 20/);
});

test("overlaps can be made blocking, as the Completion sheet needs", () => {
  const result = validateIntervals(
    [layer("a", 0, 20), layer("b", 10, 30)],
    { overlapSeverity: "error" },
  );

  assert.equal(result.canSave, false);
});

test("intervals that merely touch do not overlap", () => {
  const result = validateIntervals([layer("a", 0, 10), layer("b", 10, 20)]);

  assert.equal(result.isClean, true);
});

test("overlaps are found whatever order the layers arrive in", () => {
  const result = validateIntervals([
    layer("b", 10, 30, "Sand"),
    layer("a", 0, 20, "Clay"),
  ]);

  assert.equal(result.isClean, false);
});

test("a fully enclosed interval is caught", () => {
  const result = validateIntervals([
    layer("a", 0, 50, "Clay"),
    layer("b", 10, 20, "Sand"),
  ]);

  assert.equal(result.isClean, false);
});

test("messages are grouped by the layer they belong to", () => {
  const result = validateIntervals([layer("a", 20, 10), layer("b", 0, 5)]);

  assert.equal((result.issuesById.get("a") ?? []).length, 1);
  assert.equal(result.issuesById.has("b"), false);
});

test("only complete intervals are drawable", () => {
  assert.equal(isDrawable(layer("a", 0, 10)), true);
  assert.equal(isDrawable(layer("a", 10, 0)), false);
  assert.equal(isDrawable(layer("a", 5, 5)), false);
  assert.equal(isDrawable(layer("a", null, 10)), false);
});

/* The depth scale (TC-DRIL-212, TC-REAM-212) */

test("the depth scale refuses to collapse on a blank or zero depth", () => {
  assert.equal(createSafeDepthScale(null, 0, 500), null);
  assert.equal(createSafeDepthScale(0, 0, 500), null);
  assert.equal(createSafeDepthScale(-10, 0, 500), null);
  assert.equal(createSafeDepthScale(Number.NaN, 0, 500), null);
});

test("a usable depth maps the surface to the top and the bottom to the base", () => {
  const scale = createSafeDepthScale(100, 20, 500);

  assert.notEqual(scale, null);
  assert.equal(scale!(0), 20);
  assert.equal(scale!(100), 520);
  assert.equal(scale!(50), 270);
});

/* The Completion sheet asks for the bottom first */

test("messages name the fields the sheet actually shows", () => {
  const result = validateIntervals([layer("a", 165, 117, "Gravel")], {
    itemLabel: "material",
    shallowLabel: "To depth",
    deepLabel: "From bottom depth",
  });

  // Stored shallow > stored deep, i.e. the user put the shallower value
  // in the bottom box.
  assert.equal(result.canSave, false);
  assert.match(result.issues[0].message, /To depth must be shallower/);
  assert.match(result.issues[0].message, /From bottom depth/);
});

test("a material entered bottom-first is valid once stored correctly", () => {
  // The editor writes the bottom box into toDepth and the top box into
  // fromDepth, so the stored pair stays shallow <= deep.
  const result = validateIntervals([layer("a", 117, 165, "Gravel")], {
    itemLabel: "material",
    shallowLabel: "To depth",
    deepLabel: "From bottom depth",
  });

  assert.equal(result.canSave, true);
});

test("a half-filled material names both boxes", () => {
  const result = validateIntervals([layer("a", null, null)], {
    itemLabel: "material",
    shallowLabel: "To depth",
    deepLabel: "From bottom depth",
  });

  assert.match(result.issues[0].message, /To depth and the From bottom depth/);
});
