import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWellTimeline, recordedCalendarDate } from "./wellTimeline.ts";

test("empty and never-recorded dates remain absent", () => {
  for (const value of [null, undefined, "", "TBC", "~2019", "2026", "2026-02-30"]) {
    assert.equal(recordedCalendarDate(value), null);
  }
  assert.ok(buildWellTimeline({}).every((item) => item.date === null));
});

test("actual dates stay on their own milestones, not inferred for others", () => {
  const result = buildWellTimeline({
    drillingEndDateTime: "2026-07-07T16:20:00",
    airliftDate: "2026-07-12",
  });
  assert.deepEqual(result.map(({key, date}) => [key, date]), [
    ["planning", null],
    ["drillingCompleted", "2026-07-07"],
    ["airlift", "2026-07-12"],
    ["pumpingTest", null],
    ["stepDrawdown", null],
    ["validation", null],
  ]);
});

test("invalid calendar values cannot become a milestone", () => {
  assert.equal(recordedCalendarDate("2026-13-01"), null);
  assert.equal(recordedCalendarDate("2026-02-29"), null);
  assert.equal(recordedCalendarDate("2024-02-29"), "2024-02-29");
  assert.equal(recordedCalendarDate(" 2026-07-07 "), "2026-07-07");
});
