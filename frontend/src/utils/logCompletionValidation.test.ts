import { test } from "node:test";
import assert from "node:assert/strict";

import { validateLogEntries } from "./logCompletionValidation.ts";
import type { LogCompletionEntry } from "../types/logCompletion.types.ts";

const entry = (
  id: string,
  overrides: Partial<LogCompletionEntry> = {},
): LogCompletionEntry =>
  ({
    id,
    logCompletionId: "log-1",
    sequence: 1,
    fromDateTime: "2026-10-08T08:00:00",
    depthBottom: null,
    depthTop: null,
    phaseId: "PHASE_GRAVEL",
    bags: null,
    weightKg: null,
    comment: "",
    ...overrides,
  }) as LogCompletionEntry;

test("a log running forwards in time is clean", () => {
  const result = validateLogEntries([
    entry("a", { fromDateTime: "2026-10-08T08:00:00" }),
    entry("b", { fromDateTime: "2026-10-08T09:30:00" }),
  ]);

  assert.equal(result.canSave, true);
  assert.equal(result.issues.length, 0);
});

test("a row starting before the one above blocks the save", () => {
  const result = validateLogEntries([
    entry("a", { fromDateTime: "2026-10-08T09:00:00" }),
    entry("b", { fromDateTime: "2026-10-08T08:00:00" }),
  ]);

  assert.equal(result.canSave, false);
  assert.match(result.issues[0].message, /negative duration/);
});

test("two rows at the same time warn but do not block", () => {
  // A third row is needed: a duplicate on the LAST row is deliberately
  // not flagged, because a newly added row inherits the time above it.
  const result = validateLogEntries([
    entry("a", { fromDateTime: "2026-10-08T08:00:00" }),
    entry("b", { fromDateTime: "2026-10-08T08:00:00" }),
    entry("c", { fromDateTime: "2026-10-08T09:00:00" }),
  ]);

  assert.equal(result.canSave, true);
  assert.equal(result.issues[0].severity, "warning");
});

test("a missing start time blocks, except on the last row", () => {
  const middle = validateLogEntries([
    entry("a", { fromDateTime: null }),
    entry("b", { fromDateTime: "2026-10-08T09:00:00" }),
  ]);

  const last = validateLogEntries([
    entry("a", { fromDateTime: "2026-10-08T08:00:00" }),
    entry("b", { fromDateTime: null }),
  ]);

  assert.equal(middle.canSave, false);
  assert.equal(last.canSave, true, "the work may simply not have happened yet");
});

test("Top deeper than Bottom blocks: filling raises the column", () => {
  const result = validateLogEntries([
    entry("a", { depthBottom: 50, depthTop: 70 }),
  ]);

  assert.equal(result.canSave, false);
  assert.match(result.issues[0].message, /raises the column/);
});

test("Top shallower than Bottom is the normal case", () => {
  const result = validateLogEntries([
    entry("a", { depthBottom: 70, depthTop: 50 }),
  ]);

  assert.equal(result.canSave, true);
});

test("equal depths are allowed: a row that moved nothing", () => {
  const result = validateLogEntries([
    entry("a", { depthBottom: 50, depthTop: 50 }),
  ]);

  assert.equal(result.canSave, true);
});

test("negative depths and bags block the save", () => {
  const depth = validateLogEntries([entry("a", { depthBottom: -5 })]);
  const bags = validateLogEntries([entry("b", { bags: -2 })]);

  assert.equal(depth.canSave, false);
  assert.equal(bags.canSave, false);
});

test("a depth past the final depth warns but does not block", () => {
  const result = validateLogEntries([entry("a", { depthBottom: 150 })], {
    maxDepth: 120,
  });

  assert.equal(result.canSave, true);
  assert.match(result.issues[0].message, /120/);
});

test("no final depth means nothing is enforced on depth range", () => {
  const result = validateLogEntries([entry("a", { depthBottom: 9999 })], {
    maxDepth: null,
  });

  assert.equal(result.issues.length, 0);
});

test("messages are grouped by the row they belong to", () => {
  const result = validateLogEntries([
    entry("a", { depthBottom: 50, depthTop: 70 }),
    entry("b", { fromDateTime: "2026-10-08T09:00:00" }),
  ]);

  assert.equal((result.issuesById.get("a") ?? []).length, 1);
  assert.equal(result.issuesById.has("b"), false);
});

/* A new row inherits the previous start time */

test("a duplicate start on the last row is not flagged", () => {
  // addEntry copies the previous row's time down so it can be adjusted.
  // Warning the instant the row appears would be noise.
  const result = validateLogEntries([
    entry("a", { fromDateTime: "2026-10-08T08:00:00" }),
    entry("b", { fromDateTime: "2026-10-08T08:00:00" }),
  ]);

  assert.equal(result.issues.length, 0);
});

test("a duplicate start in the middle of the log is still flagged", () => {
  const result = validateLogEntries([
    entry("a", { fromDateTime: "2026-10-08T08:00:00" }),
    entry("b", { fromDateTime: "2026-10-08T08:00:00" }),
    entry("c", { fromDateTime: "2026-10-08T09:00:00" }),
  ]);

  assert.equal(result.issues.length, 1);
  assert.equal(result.issues[0].severity, "warning");
  assert.equal(result.canSave, true);
});

test("a row going backwards still blocks, last row or not", () => {
  const result = validateLogEntries([
    entry("a", { fromDateTime: "2026-10-08T09:00:00" }),
    entry("b", { fromDateTime: "2026-10-08T08:00:00" }),
  ]);

  assert.equal(result.canSave, false);
});

/* A new row continues from the one above */

test("a row inheriting the previous top as its bottom is valid", () => {
  // Filling raises the column, so where one pour finished is where the
  // next starts: row 1 ends at 140, row 2 therefore begins at 140.
  const result = validateLogEntries([
    entry("a", { depthBottom: 165, depthTop: 140 }),
    entry("b", { depthBottom: 140, depthTop: 117 }),
  ]);

  assert.equal(result.canSave, true);
  assert.equal(result.issues.length, 0);
});

test("a bottom depth with no top yet is not an error", () => {
  // Exactly the state a freshly added row is in.
  const result = validateLogEntries([
    entry("a", { depthBottom: 165, depthTop: 140 }),
    entry("b", { depthBottom: 140, depthTop: null }),
  ]);

  assert.equal(result.canSave, true);
});

test("the inherited value does not excuse a reversed pair", () => {
  // If the user types a top DEEPER than the inherited bottom, that is
  // still the column going downwards, which filling cannot do.
  const result = validateLogEntries([
    entry("a", { depthBottom: 165, depthTop: 140 }),
    entry("b", { depthBottom: 140, depthTop: 150 }),
  ]);

  assert.equal(result.canSave, false);
  assert.match(result.issues[0].message, /raises the column/);
});
