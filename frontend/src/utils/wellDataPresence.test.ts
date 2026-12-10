import assert from "node:assert/strict";
import test from "node:test";
import { presenceFromRecord } from "./wellDataPresence.ts";

test("a saved record counts as present even when fields are blank", () => {
  assert.equal(presenceFromRecord({}), "present");
  assert.equal(presenceFromRecord({ entries: [] }), "present");
});
test("missing records count as absent", () => {
  assert.equal(presenceFromRecord(null), "absent");
  assert.equal(presenceFromRecord(undefined), "absent");
});
