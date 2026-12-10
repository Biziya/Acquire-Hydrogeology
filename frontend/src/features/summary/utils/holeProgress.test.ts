import { test } from "node:test";
import assert from "node:assert/strict";

import {
  ANY_PROGRESS,
  filterByHoleId,
  filterByProgress,
  holeProgress,
  matchesHoleId,
} from "./holeProgress.ts";

/* ------------------------------------------------------------------ */
/* How far a hole has got                                              */
/* ------------------------------------------------------------------ */

test("started and not finished is in progress", () => {
  // The one people actually ask for.
  assert.equal(
    holeProgress({ startDate: "2026-03-01", endDate: null }),
    "in-progress",
  );
});

test("both dates recorded is finished", () => {
  assert.equal(
    holeProgress({ startDate: "2026-03-01", endDate: "2026-03-14" }),
    "finished",
  );
});

test("neither date is not started", () => {
  assert.equal(holeProgress({ startDate: null, endDate: null }), "not-started");
  assert.equal(holeProgress({}), "not-started");
});

test("an end date with no start is kept apart as unknown", () => {
  /*
   * Contradictory, and common in data loaded from old spreadsheets.
   * Counting it as finished would hide it from somebody hunting for
   * stragglers.
   */
  assert.equal(
    holeProgress({ startDate: null, endDate: "2026-03-14" }),
    "unknown",
  );
});

test("a blank or whitespace date is not a date", () => {
  /*
   * The view returns "" as readily as null, and a cell holding three
   * spaces is still an empty cell.
   */
  assert.equal(holeProgress({ startDate: "", endDate: "" }), "not-started");
  assert.equal(
    holeProgress({ startDate: "   ", endDate: "\t" }),
    "not-started",
  );
  assert.equal(
    holeProgress({ startDate: "2026-03-01", endDate: "   " }),
    "in-progress",
  );
});

test("text that is not a date still counts as recorded", () => {
  /*
   * Both columns are nvarchar in the view and hold things like "TBC"
   * and "~2019". Nothing here parses them - the question is only
   * whether somebody wrote something, which is what "has it
   * finished?" actually means.
   */
  assert.equal(
    holeProgress({ startDate: "early 2019", endDate: null }),
    "in-progress",
  );
  assert.equal(
    holeProgress({ startDate: "~2019", endDate: "TBC" }),
    "finished",
  );
});

/* ------------------------------------------------------------------ */
/* Filtering a campaign by it                                          */
/* ------------------------------------------------------------------ */

const HOLES = [
  { hole: { holeId: "IZO_450_056_39_B", startDate: "2026-03-01", endDate: null } },
  { hole: { holeId: "IZO_450_057_12_A", startDate: "2026-02-01", endDate: "2026-02-20" } },
  { hole: { holeId: "IZO_456_064_47_B", startDate: null, endDate: null } },
  { hole: { holeId: "IZO_456_099_01_C", startDate: null, endDate: "2025-12-01" } },
];

test("in progress finds the started-but-unfinished holes", () => {
  assert.deepEqual(
    filterByProgress(HOLES, "in-progress").map((o) => o.hole.holeId),
    ["IZO_450_056_39_B"],
  );
});

test("each state selects only its own holes", () => {
  assert.equal(filterByProgress(HOLES, "finished").length, 1);
  assert.equal(filterByProgress(HOLES, "not-started").length, 1);
  assert.equal(filterByProgress(HOLES, "unknown").length, 1);
});

test("no filter returns everything, as the other filters do", () => {
  assert.equal(filterByProgress(HOLES, ANY_PROGRESS).length, 4);
});

test("the caller's list is never mutated", () => {
  const holes = [...HOLES];

  filterByProgress(holes, "finished");

  assert.equal(holes.length, 4);
});

/* ------------------------------------------------------------------ */
/* Searching by well id                                                */
/* ------------------------------------------------------------------ */

test("a fragment matches anywhere in the id", () => {
  /*
   * These ids are long and structured, and the part being looked for
   * is usually in the middle.
   */
  assert.equal(matchesHoleId("IZO_450_056_39_B", "056"), true);
  assert.equal(matchesHoleId("IZO_450_056_39_B", "39_B"), true);
  assert.equal(matchesHoleId("IZO_450_056_39_B", "IZO"), true);
});

test("searching ignores case", () => {
  assert.equal(matchesHoleId("IZO_450_056_39_B", "izo_450"), true);
  assert.equal(matchesHoleId("izo_450_056_39_b", "IZO_450"), true);
});

test("a search that matches nothing matches nothing", () => {
  assert.equal(matchesHoleId("IZO_450_056_39_B", "XYZ"), false);
});

test("an empty search matches everything", () => {
  assert.equal(matchesHoleId("IZO_450_056_39_B", ""), true);
  assert.equal(matchesHoleId("IZO_450_056_39_B", "   "), true);
  assert.equal(filterByHoleId(HOLES, "").length, 4);
});

test("whitespace around a pasted id is ignored", () => {
  assert.equal(matchesHoleId("IZO_450_056_39_B", "  056  "), true);
});

test("filtering by id narrows the list", () => {
  assert.deepEqual(
    filterByHoleId(HOLES, "izo_456").map((o) => o.hole.holeId),
    ["IZO_456_064_47_B", "IZO_456_099_01_C"],
  );
});

test("the two filters compose", () => {
  // Narrow to a project, then to what is still being drilled.
  const inProgress = filterByProgress(filterByHoleId(HOLES, "IZO_450"), "in-progress");

  assert.deepEqual(
    inProgress.map((o) => o.hole.holeId),
    ["IZO_450_056_39_B"],
  );
});
