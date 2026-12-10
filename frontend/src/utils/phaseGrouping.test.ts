import { test } from "node:test";
import assert from "node:assert/strict";

import { groupRowsByPrefix, splitLabel } from "./phaseGrouping.ts";

test("a dash separates the category from the phase", () => {
  assert.deepEqual(splitLabel("Standby - Gravel curing"), {
    prefix: "Standby",
    rest: "Gravel curing",
  });
});

test("only the first dash splits, so the rest of a name survives", () => {
  // "Standby - Gel & Head Cement curing" must not lose its tail.
  assert.deepEqual(splitLabel("Standby - Gel & Head Cement curing"), {
    prefix: "Standby",
    rest: "Gel & Head Cement curing",
  });
});

test("a trailing number is what distinguishes a numbered phase", () => {
  assert.deepEqual(splitLabel("Logging Phase 1"), {
    prefix: "Logging Phase",
    rest: "1",
  });
  assert.deepEqual(splitLabel("Logging Phase 12"), {
    prefix: "Logging Phase",
    rest: "12",
  });
});

test("a name with neither stands alone", () => {
  assert.deepEqual(splitLabel("Standby driller"), {
    prefix: null,
    rest: "Standby driller",
  });
});

test("a bare number is not split into nothing plus a number", () => {
  assert.deepEqual(splitLabel("1"), { prefix: null, rest: "1" });
});

/* ------------------------------------------------------------------ */
/* Grouping                                                            */
/* ------------------------------------------------------------------ */

test("numbered phases collapse under one heading", () => {
  /*
   * The reported case: "Logging Phase 1 / Logging Phase 2 / Logging
   * Phase 3" becomes "Logging Phase" once, then 1, 2, 3.
   */
  const groups = groupRowsByPrefix([
    { label: "Logging Phase 1", hours: 4 },
    { label: "Logging Phase 2", hours: 2.5 },
    { label: "Logging Phase 3", hours: 1 },
  ]);

  assert.equal(groups.length, 1);
  assert.equal(groups[0].prefix, "Logging Phase");
  assert.deepEqual(
    groups[0].rows.map((row) => row.label),
    ["1", "2", "3"],
  );
});

test("the hours travel with their row", () => {
  const groups = groupRowsByPrefix([
    { label: "Logging Phase 1", hours: 4 },
    { label: "Logging Phase 2", hours: 2.5 },
  ]);

  assert.deepEqual(
    groups[0].rows.map((row) => row.hours),
    [4, 2.5],
  );
});

test("standby phases collapse too", () => {
  const groups = groupRowsByPrefix([
    { label: "Standby - Gravel curing", hours: 12 },
    { label: "Standby - Clay Plug curing", hours: 6 },
    { label: "Standby - Cement curing", hours: 24 },
  ]);

  assert.equal(groups[0].prefix, "Standby");
  assert.deepEqual(
    groups[0].rows.map((row) => row.label),
    ["Gravel curing", "Clay Plug curing", "Cement curing"],
  );
});

test("a row on its own keeps its whole name", () => {
  /*
   * Hoisting a prefix above a single row splits one readable line
   * into a heading and a stub.
   */
  const groups = groupRowsByPrefix([{ label: "Logging Phase 1", hours: 4 }]);

  assert.equal(groups[0].prefix, null);
  assert.equal(groups[0].rows[0].label, "Logging Phase 1");
});

test("unrelated rows are left alone, in order", () => {
  const groups = groupRowsByPrefix([
    { label: "Standby driller", hours: 3 },
    { label: "Standby Orano", hours: 1 },
  ]);

  assert.equal(groups.length, 2);
  assert.deepEqual(
    groups.map((group) => group.rows[0].label),
    ["Standby driller", "Standby Orano"],
  );
});

test("grouping follows the order the work happened in", () => {
  /*
   * Consecutive only. Gathering a category from across the list would
   * reorder rows that are read down as a sequence.
   */
  const groups = groupRowsByPrefix([
    { label: "Logging Phase 1", hours: 4 },
    { label: "Standby driller", hours: 3 },
    { label: "Logging Phase 2", hours: 2 },
  ]);

  assert.equal(groups.length, 3);
  assert.deepEqual(
    groups.map((group) => group.prefix),
    [null, null, null],
  );
  assert.equal(groups[0].rows[0].label, "Logging Phase 1");
  assert.equal(groups[2].rows[0].label, "Logging Phase 2");
});

test("no rows gives no groups", () => {
  assert.deepEqual(groupRowsByPrefix([]), []);
});

test("every row survives the grouping", () => {
  // Nothing is dropped, whatever the names look like.
  const rows = [
    { label: "Logging Phase 1", hours: 1 },
    { label: "Logging Phase 2", hours: 2 },
    { label: "Standby - Cement curing", hours: 3 },
    { label: "Standby driller", hours: 4 },
  ];

  const total = groupRowsByPrefix(rows).reduce(
    (sum, group) => sum + group.rows.length,
    0,
  );

  assert.equal(total, rows.length);
});
