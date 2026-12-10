import assert from "node:assert/strict";
import { test } from "node:test";
import { overviewProgressCounts } from "./overviewMetrics.ts";

test("overview counts every supplied well exactly once", () => {
  assert.deepEqual(overviewProgressCounts([
    { hole: { startDate: null, endDate: null } },
    { hole: { startDate: "2026-05", endDate: null } },
    { hole: { startDate: "~2019", endDate: "TBC" } },
    { hole: { startDate: null, endDate: "2026" } },
  ]), { total: 4, notStarted: 1, inProgress: 1, finished: 1, unclear: 1 });
});

test("overview of an empty result set reports zeroes", () => {
  assert.deepEqual(overviewProgressCounts([]), {
    total: 0, notStarted: 0, inProgress: 0, finished: 0, unclear: 0,
  });
});

test("overview counts whitespace as unrecorded, not as a date", () => {
  const counts = overviewProgressCounts([
    { hole: { startDate: "  ", endDate: "" } },
    { hole: { startDate: "2026", endDate: "\t" } },
  ]);
  assert.equal(counts.notStarted, 1);
  assert.equal(counts.inProgress, 1);
});
