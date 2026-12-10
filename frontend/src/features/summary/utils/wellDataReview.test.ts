import assert from "node:assert/strict";
import test from "node:test";
import { reviewAirlift, reviewCaliper, reviewLogCompletion } from "./wellDataReview.ts";
import type { AirliftReportModel } from "#features/airlift/types.ts";
import type { CaliperLogModel } from "#features/caliper/types.ts";
import type { LogCompletionModel } from "#features/log-completion/types.ts";

test("missing records are never treated as complete", () => {
  assert.equal(reviewCaliper(null).state, "not-recorded");
  assert.equal(reviewAirlift(null).state, "not-recorded");
  assert.equal(reviewLogCompletion(null).state, "not-recorded");
});

test("saved but blank records require review", () => {
  assert.equal(reviewCaliper({ readings: [] } as unknown as CaliperLogModel).state, "needs-review");
  assert.equal(reviewAirlift({ steps: [] } as unknown as AirliftReportModel).state, "needs-review");
  assert.equal(reviewLogCompletion({ entries: [] } as unknown as LogCompletionModel).state, "needs-review");
});

test("caliper gaps are flagged, valid readings pass limited checks", () => {
  const log = { readings: [{ depth: 1, caliper: null, isSeed: false }] } as CaliperLogModel;
  assert.equal(reviewCaliper(log).state, "needs-review");
  log.readings[0].caliper = 120;
  assert.equal(reviewCaliper(log).state, "no-obvious-issues");
});

test("airlift step start times are checked", () => {
  const report = { steps: [{ fromTime: "28:40" }] } as AirliftReportModel;
  assert.equal(reviewAirlift(report).state, "needs-review");
  report.steps[0].fromTime = "08:40";
  assert.equal(reviewAirlift(report).state, "no-obvious-issues");
});

test("log completion uses existing phase-log validator", () => {
  const log = { entries: [
    { id: "a", fromDateTime: "2026-11-11T11:00:00", depthBottom: 10, depthTop: 12, bags: 1 },
  ] } as LogCompletionModel;
  assert.equal(reviewLogCompletion(log).state, "needs-review");
  log.entries[0].depthTop = 9;
  assert.equal(reviewLogCompletion(log).state, "no-obvious-issues");
});
