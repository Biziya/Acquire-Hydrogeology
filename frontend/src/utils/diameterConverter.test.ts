import assert from "node:assert/strict";
import test from "node:test";
import { convertInchToMm } from "./diameterConverter.ts";

test("decimal, fraction and mixed-fraction inches convert to mm", () => {
  assert.equal(convertInchToMm("8.5"), "215.90");
  assert.equal(convertInchToMm("1/2"), "12.70");
  assert.equal(convertInchToMm("8 1/2"), "215.90");
});

test("blank or unreadable input gives blank", () => {
  assert.equal(convertInchToMm(""), "");
  assert.equal(convertInchToMm("abc"), "");
});

test("a zero denominator gives blank, not Infinity", () => {
  assert.equal(convertInchToMm("1/0"), "");
  assert.equal(convertInchToMm("8 1/0"), "");
});
