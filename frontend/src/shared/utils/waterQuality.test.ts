import assert from "node:assert/strict";
import test from "node:test";
import { isLegacyWaterQuality, WATER_QUALITY_OPTIONS } from "./waterQuality.ts";

test("water quality has five ordered canonical values", () => {
  assert.deepEqual([...WATER_QUALITY_OPTIONS], [
    "Clear", "Slightly Turbid", "Turbid", "Very Turbid", "Muddy",
  ]);
});

test("blank and standard values are not legacy", () => {
  assert.equal(isLegacyWaterQuality(""), false);
  for (const value of WATER_QUALITY_OPTIONS) {
    assert.equal(isLegacyWaterQuality(value), false);
  }
});

test("previous free text remains detectable", () => {
  assert.equal(isLegacyWaterQuality("Pure"), true);
});
