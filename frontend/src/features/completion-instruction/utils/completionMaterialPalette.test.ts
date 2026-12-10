import { test } from "node:test";
import assert from "node:assert/strict";
import { MATERIAL_COLOUR } from "./completionMaterial.utils.ts";

test("completion palette keeps each material distinct", () => {
  assert.equal(MATERIAL_COLOUR.gravel.fill, "#fdba74");
  assert.equal(MATERIAL_COLOUR.clay.fill, "#86efac");
  assert.equal(MATERIAL_COLOUR.cement.fill, "#d4d4d8");
  assert.equal(MATERIAL_COLOUR.gelCement.fill, "#93c5fd");
});
