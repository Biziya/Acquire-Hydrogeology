import { test } from "node:test";
import assert from "node:assert/strict";
import { filterByDepthBounds, parseDepthBounds } from "./summaryDepthFilter.ts";

const HOLES = [
  { hole: { holeId: "zero", maxDepth: 0 } },
  { hole: { holeId: "shallow", maxDepth: 99.5 } },
  { hole: { holeId: "limit", maxDepth: 100 } },
  { hole: { holeId: "deep", maxDepth: 167 } },
  { hole: { holeId: "unrecorded", maxDepth: null } },
  { hole: { holeId: "invalid", maxDepth: Number.NaN } },
];

function ids(minimum: string, maximum: string): string[] {
  return filterByDepthBounds(HOLES, parseDepthBounds(minimum, maximum)).map(
    ({ hole }) => hole.holeId,
  );
}

test("blank bounds keep every hole, including missing depths", () => {
  assert.deepEqual(ids("", ""), HOLES.map(({ hole }) => hole.holeId));
});

test("zero is a reading and does not mean never recorded", () => {
  assert.deepEqual(ids("0", "0"), ["zero"]);
  assert.deepEqual(ids("", "0"), ["zero"]);
});

test("inclusive ranges filter all candidates and exclude missing depths", () => {
  assert.deepEqual(ids("99.5", "100"), ["shallow", "limit"]);
  assert.deepEqual(ids("100", ""), ["limit", "deep"]);
  assert.deepEqual(ids("", "100"), ["zero", "shallow", "limit"]);
});

test("invalid numeric inputs and reversed bounds are distinguished", () => {
  assert.deepEqual(parseDepthBounds("TBC", "200"), {
    valid: false,
    reason: "minimum",
  });
  assert.deepEqual(parseDepthBounds("0", "Infinity"), {
    valid: false,
    reason: "maximum",
  });
  assert.deepEqual(parseDepthBounds("-1", ""), {
    valid: false,
    reason: "minimum",
  });
  assert.deepEqual(parseDepthBounds("200", "100"), {
    valid: false,
    reason: "range",
  });
  assert.deepEqual(ids("200", "100"), HOLES.map(({ hole }) => hole.holeId));
});

test("invalid source depths are never treated as zero", () => {
  const holes = [{ hole: { maxDepth: -2 } }, { hole: { maxDepth: undefined } }];
  assert.deepEqual(filterByDepthBounds(holes, parseDepthBounds("", "100")), []);
});
