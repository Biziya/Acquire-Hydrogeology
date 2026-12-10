import assert from "node:assert/strict";
import test from "node:test";
import { sortAirliftSessions } from "./airliftSessions.ts";
import type { AirliftReportSummary } from "../types/airlift.types.ts";

const row = (id: string, headerDate: string, createdDate: string): AirliftReportSummary => ({
  id, drillHoleId: "BH-01", headerDate, createdDate, modifiedDate: null,
});

test("sorts sessions newest date first without mutating the list", () => {
  const before = [row("old", "2026-11-10", "2026-11-10"), row("new", "2026-11-12", "2026-11-12")];
  assert.deepEqual(sortAirliftSessions(before).map(x => x.id), ["new", "old"]);
  assert.deepEqual(before.map(x => x.id), ["old", "new"]);
});

test("retains distinct Airlift sessions made on the same day", () => {
  const before = [row("one", "2026-11-12", "2026-11-12T08:00:00"), row("two", "2026-11-12", "2026-11-12T11:00:00")];
  assert.deepEqual(sortAirliftSessions(before).map(x => x.id), ["two", "one"]);
});

test("keeps the unique record id even if dates are blank", () => {
  const result = sortAirliftSessions([row("first", "", "2026-11-10"), row("second", "", "2026-11-11")]);
  assert.equal(result.length, 2);
  assert.notEqual(result[0]?.id, result[1]?.id);
});
