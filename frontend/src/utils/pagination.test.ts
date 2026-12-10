import { test } from "node:test";
import assert from "node:assert/strict";

import {
  clampPage,
  pageCount,
  pageOf,
  pageRangeLabel,
} from "./pagination.ts";

const holes = Array.from({ length: 103 }, (_, index) => `H${index + 1}`);

/* ------------------------------------------------------------------ */
/* Counting                                                            */
/* ------------------------------------------------------------------ */

test("a partial last page still counts", () => {
  assert.equal(pageCount(103, 25), 5);
  assert.equal(pageCount(100, 25), 4);
});

test("an empty list is one page, not none", () => {
  // Zero pages would make "page 1 of 0" and disable every control.
  assert.equal(pageCount(0, 25), 1);
});

test("a nonsense page size does not divide by zero", () => {
  assert.equal(pageCount(103, 0), 1);
  assert.equal(pageCount(103, -5), 1);
});

/* ------------------------------------------------------------------ */
/* Staying in range                                                    */
/* ------------------------------------------------------------------ */

test("a page past the end comes back to the last one", () => {
  /*
   * Narrowing a filter can leave the user on page 9 of a list that now
   * has two, which would show an empty table and no way back.
   */
  assert.equal(clampPage(9, 40, 25), 2);
});

test("a page before the first comes back to one", () => {
  assert.equal(clampPage(0, 103, 25), 1);
  assert.equal(clampPage(-3, 103, 25), 1);
});

test("a page inside the range is left alone", () => {
  assert.equal(clampPage(3, 103, 25), 3);
});

test("an empty list still reports page one", () => {
  assert.equal(clampPage(4, 0, 25), 1);
});

/* ------------------------------------------------------------------ */
/* The slice                                                           */
/* ------------------------------------------------------------------ */

test("the first page starts at the first item", () => {
  const first = pageOf(holes, 1, 25);

  assert.equal(first.length, 25);
  assert.equal(first[0], "H1");
  assert.equal(first[24], "H25");
});

test("a middle page starts where the previous one stopped", () => {
  assert.equal(pageOf(holes, 2, 25)[0], "H26");
  assert.equal(pageOf(holes, 3, 25)[0], "H51");
});

test("the last page holds only what is left", () => {
  const last = pageOf(holes, 5, 25);

  assert.equal(last.length, 3);
  assert.equal(last[0], "H101");
  assert.equal(last[2], "H103");
});

test("asking past the end gives the last page, not nothing", () => {
  assert.deepEqual(pageOf(holes, 99, 25), pageOf(holes, 5, 25));
});

test("every item appears on exactly one page", () => {
  const seen = [
    ...pageOf(holes, 1, 25),
    ...pageOf(holes, 2, 25),
    ...pageOf(holes, 3, 25),
    ...pageOf(holes, 4, 25),
    ...pageOf(holes, 5, 25),
  ];

  assert.deepEqual(seen, holes);
  assert.equal(new Set(seen).size, holes.length);
});

test("an empty list pages to nothing without throwing", () => {
  assert.deepEqual(pageOf([], 1, 25), []);
});

/* ------------------------------------------------------------------ */
/* The label                                                           */
/* ------------------------------------------------------------------ */

test("the range names the rows actually on screen", () => {
  assert.equal(pageRangeLabel(103, 1, 25), "1-25 of 103 holes");
  assert.equal(pageRangeLabel(103, 2, 25), "26-50 of 103 holes");
});

test("the last page's range stops at the total", () => {
  assert.equal(pageRangeLabel(103, 5, 25), "101-103 of 103 holes");
});

test("a single item is not pluralised", () => {
  assert.equal(pageRangeLabel(1, 1, 25), "1-1 of 1 hole");
});

test("an empty list says so rather than reporting 1-0 of 0", () => {
  assert.equal(pageRangeLabel(0, 1, 25), "Nothing to show");
});

test("large totals are grouped so they can be read", () => {
  assert.match(pageRangeLabel(12840, 1, 25), /12,840/);
});

test("the noun follows the caller", () => {
  assert.equal(pageRangeLabel(2, 1, 25, "well"), "1-2 of 2 wells");
});
