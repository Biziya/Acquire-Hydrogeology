import { test } from "node:test";
import assert from "node:assert/strict";
import { tubingComponentSummary } from "./tubingComponentSummary.ts";
import type { TubingInterval } from "../types/tubingInstruction.types.ts";
import type { CasingEquipment } from "#shared/types/common.types.ts";

const EQUIPMENT = [
  { id: "up", caseType: "UpperCasing" },
  { id: "low", caseType: "LowerCasing" },
  { id: "scr", caseType: "Screen" },
  { id: "cen", caseType: "Centraliser" },
] as CasingEquipment[];
const INFO = {
  id: "i", drillHoleId: "h", projectId: "p",
  upperCasingSupplierId: "knk", lowerCasingSupplierId: "stw",
  screenSupplierId: "stw", screenMaterialId: "pvc", screenSlot: 0.5,
};
const SUPPLIERS = [{id: "knk", name: "KNK"}, {id: "stw", name: "Stüwa"}];
const MATERIALS = [{id: "pvc", name: "PVC"}];
function row(id: string, tubeTypeId: string | null, length: number, diameter: number | null, hasCentralizer = false): TubingInterval {
  return { id, drillHoleId: "h", sequence: Number(id) || 1, tubeTypeId, length, diameter, totalLength: null, hasCentralizer };
}

test("groups by equipment, supplier, diameter and actual joint length", () => {
  const result = tubingComponentSummary([
    row("1", "up", 5.73, 140), row("2", "up", 5.73, 140),
    row("3", "up", 1.4, 140), row("4", "low", 5.70, 100),
  ], EQUIPMENT, INFO, SUPPLIERS, MATERIALS);
  assert.equal(result.rows.length, 3);
  assert.deepEqual(result.rows.map((r) => [r.supplier, r.jointLengthM, r.quantity, r.totalLengthM]), [
    ["KNK", 5.73, 2, 11.46], ["KNK", 1.4, 1, 1.4], ["Stüwa", 5.7, 1, 5.7],
  ]);
});

test("screen type contains known material and slot, including recorded zero", () => {
  const result = tubingComponentSummary([row("1", "scr", 5.66, 100)], EQUIPMENT,
    {...INFO, screenSlot: 0}, SUPPLIERS, MATERIALS);
  assert.equal(result.rows[0].screenType, "PVC · Slot 0 mm");
  assert.equal(result.rows[0].supplier, "Stüwa");
});

test("missing values stay unknown rather than becoming zero or a guessed supplier", () => {
  const result = tubingComponentSummary([row("1", "up", 0, null)], EQUIPMENT, null, [], []);
  assert.equal(result.rows[0].diameterMm, null);
  assert.equal(result.rows[0].supplier, null);
  assert.equal(result.rows[0].jointLengthM, 0);
  assert.equal(result.rows[0].totalLengthM, 0);
  assert.equal(tubingComponentSummary([], EQUIPMENT, null, [], []).rows.length, 0);
});

test("unresolved equipment remains visible and centralisers do not add pipe metres", () => {
  const result = tubingComponentSummary([
    row("1", "missing", 2, 100), row("2", "cen", 2, 100), row("3", "scr", 5.66, 100, true),
  ], EQUIPMENT, INFO, SUPPLIERS, MATERIALS);
  assert.equal(result.unknownRows, 1);
  assert.equal(result.centralizersMarked, 1);
  assert.equal(result.rows[0].component, "Unknown equipment (missing)");
  assert.equal(result.rows[1].totalLengthM, null);
});

test("a never-recorded length stays blank and an unknown supplier is identified", () => {
  const unrecorded = { ...row("1", "up", 2, 140), length: null } as unknown as TubingInterval;
  const result = tubingComponentSummary([unrecorded], EQUIPMENT, INFO, [], MATERIALS);
  assert.equal(result.rows[0].jointLengthM, null);
  assert.equal(result.rows[0].totalLengthM, null);
  assert.equal(result.rows[0].supplier, "Unknown supplier (knk)");
});
