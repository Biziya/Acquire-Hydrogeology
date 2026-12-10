import { test } from "node:test";
import assert from "node:assert/strict";

import { withBlanksAsNull, withBlanksAsNullInList } from "./savePayload.ts";

test("blank optional ids become null, so the foreign key is not pointed at ''", () => {
  const result = withBlanksAsNull({
    id: "abc-123",
    drillHoleId: "TEST_HOLE",
    subContractorId: "",
    clientId: "   ",
    rigId: "RIG-1",
  });

  assert.equal(result.subContractorId, null);
  assert.equal(result.clientId, null);
  assert.equal(result.rigId, "RIG-1");
});

test("identity fields keep their empty string, so a first save is not a 400", () => {
  // `id` is blank until the server generates one. Nulling it fails
  // model binding against `public string Id { get; set; }`.
  const result = withBlanksAsNull({
    id: "",
    projectId: "PRJ-1",
    drillHoleId: "TEST_HOLE",
    subContractorId: "",
  });

  assert.equal(result.id, "");
  assert.equal(result.projectId, "PRJ-1");
  assert.equal(result.drillHoleId, "TEST_HOLE");
  assert.equal(result.subContractorId, null);
});

test("zero survives, because 0 m is the ground surface and not a blank", () => {
  const result = withBlanksAsNull({
    id: "a",
    topCoringDepth: 0,
    finalDepthInstruction: 0,
  });

  assert.equal(result.topCoringDepth, 0);
  assert.equal(result.finalDepthInstruction, 0);
});

test("false survives, because an unticked box is an answer", () => {
  const result = withBlanksAsNull({ id: "a", isCoring: false });

  assert.equal(result.isCoring, false);
});

test("NaN from a cleared number box becomes null", () => {
  const result = withBlanksAsNull({
    id: "a",
    screenSlot: Number.NaN,
    numberOfCentraliser: Number.POSITIVE_INFINITY,
  });

  assert.equal(result.screenSlot, null);
  assert.equal(result.numberOfCentraliser, null);
});

test("the original object is not mutated", () => {
  const original = { id: "a", subContractorId: "" };
  const result = withBlanksAsNull(original);

  assert.equal(original.subContractorId, "");
  assert.equal(result.subContractorId, null);
});

test("child rows keep their own ids while their blanks clear", () => {
  const rows = withBlanksAsNullInList([
    { id: "row-1", tubeTypeId: "", length: 6 },
    { id: "row-2", tubeTypeId: "PVC-1", length: 3 },
  ]);

  assert.equal(rows[0].id, "row-1");
  assert.equal(rows[0].tubeTypeId, null);
  assert.equal(rows[1].tubeTypeId, "PVC-1");
});

test("a sheet with nothing filled in still carries its identity", () => {
  const result = withBlanksAsNull({
    id: "",
    projectId: "PRJ-1",
    drillHoleId: "TEST_HOLE",
    clientId: "",
    subContractorId: "",
    hydrogeologistId: "",
    supervisorId: "",
    rigId: "",
    diameterId: "",
  });

  assert.equal(result.drillHoleId, "TEST_HOLE");
  assert.equal(result.id, "");

  for (const field of [
    "clientId",
    "subContractorId",
    "hydrogeologistId",
    "supervisorId",
    "rigId",
    "diameterId",
  ] as const) {
    assert.equal(result[field], null, `${field} should be null`);
  }
});
