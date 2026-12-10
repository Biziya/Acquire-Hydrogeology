import test from "node:test";
import assert from "node:assert/strict";
import { finalWellProfileMaterials } from "./finalWellProfile.ts";
import type { FillingMaterial } from "../../../types/completionInstruction.types";

const material = (id: string, materialType: FillingMaterial["materialType"], fromDepth: number, toDepth: number): FillingMaterial =>
  ({ id, materialType, fromDepth, toDepth, nameMn: id, nameEn: id });
const boundaries = { cementPlugTop: 117.07, clayTop: 122.07, gravelTop: 125.07, screenTop: null, screenBottom: null };

test("surface cement 0-5 remains visible and lower cement follows WellCAD", () => {
  const source = [
    material("head", "cement", 0, 5),
    material("gel", "gelCement", 5, 115),
    material("plug", "cement", 115, 120),
    material("clay", "clay", 120, 125),
    material("gravel", "gravel", 125, 141.5),
  ];
  const result = finalWellProfileMaterials(source, boundaries, 141.5);
  assert.deepEqual(result.map(m => [m.fromDepth, m.toDepth]), [
    [0,5], [5,117.07], [117.07,122.07], [122.07,125.07], [125.07,141.5],
  ]);
  assert.equal(source[0].toDepth, 5);
});

test("single deep cement remains mapped to WellCAD", () => {
  const result = finalWellProfileMaterials([material("plug", "cement", 15, 25)], {
    cementPlugTop: 17, clayTop: 28, gravelTop: null, screenTop: null, screenBottom: null,
  }, null);
  assert.deepEqual([result[0].fromDepth, result[0].toDepth], [17,28]);
});

test("single surface cement is not overwritten", () => {
  const result = finalWellProfileMaterials([material("head", "cement", 0, 5)], boundaries, 141.5);
  assert.deepEqual([result[0].fromDepth, result[0].toDepth], [0,5]);
});

test("invalid logged inverse boundaries preserve instructed plug", () => {
  const result = finalWellProfileMaterials([material("plug", "cement", 15, 25)], {
    cementPlugTop: 40, clayTop: 20, gravelTop: null, screenTop: null, screenBottom: null,
  }, null);
  assert.deepEqual([result[0].fromDepth, result[0].toDepth], [15,25]);
});
