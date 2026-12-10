import assert from "node:assert/strict";
import test from "node:test";
import { normalizeWellcadIdForMatch, wellcadIdsMatch } from "./wellIdMatch.ts";

test("WellCAD ID and HydroWorkspace ID can differ by one trailing underscore", () => {
  assert.equal(wellcadIdsMatch("IZO_458_056_43_A", "IZO_458_056_43_A_"), true);
  assert.equal(wellcadIdsMatch("IZO_458_056_43_A_", "IZO_458_056_43_A"), true);
  assert.equal(wellcadIdsMatch("IZO_458_056_43_A", "IZO_458_056_43_A"), true);
});

test("existing case-insensitive and surrounding-space handling are preserved", () => {
  assert.equal(wellcadIdsMatch(" izo_458_056_43_a ", "IZO_458_056_43_A_"), true);
});

test("internal differences and two trailing underscores are not tolerated", () => {
  assert.equal(wellcadIdsMatch("IZO_458_056_43_A", "IZO_458_056_43_B_"), false);
  assert.equal(wellcadIdsMatch("IZO_458_056_43_A", "IZO_458_056_43_A__"), false);
  assert.equal(wellcadIdsMatch("IZO_458_056_43_A", "IZO_458_056_43A_"), false);
  assert.equal(wellcadIdsMatch("IZO_458_056_43_A", "IZO_458_056_43_A-"), false);
});

test("blank/missing IDs never match", () => {
  assert.equal(wellcadIdsMatch(null, "IZO_458_056_43_A_"), false);
  assert.equal(wellcadIdsMatch("", "IZO_458_056_43_A_"), false);
  assert.equal(wellcadIdsMatch("_", "_"), false);
});

test("comparison normalization does not change actual persisted ID", () => {
  const actualDbId = "IZO_458_056_43_A_";
  assert.equal(normalizeWellcadIdForMatch(actualDbId), "IZO_458_056_43_A");
  assert.equal(actualDbId, "IZO_458_056_43_A_");
});
