import { test } from "node:test";
import assert from "node:assert/strict";

import { holePurposeText, holeStartDateText } from "./holeHeading.ts";

/* ------------------------------------------------------------------ */
/* Purpose                                                             */
/* ------------------------------------------------------------------ */

test("both halves are joined, type first", () => {
  assert.equal(
    holePurposeText({ holePurpose: "Technology", subPurpose: "Injector" }),
    "Technology — Injector",
  );
});

test("one half alone is shown without a dangling dash", () => {
  /*
   * Plenty of holes carry only one of the two. Previously only
   * subPurpose was read, so the first of these showed nothing at all.
   */
  assert.equal(
    holePurposeText({ holePurpose: "Technology", subPurpose: null }),
    "Technology",
  );
  assert.equal(
    holePurposeText({ holePurpose: null, subPurpose: "Injector" }),
    "Injector",
  );
});

test("the same word twice is not repeated", () => {
  // "Injector — Injector" reads like a fault.
  assert.equal(
    holePurposeText({ holePurpose: "Injector", subPurpose: "Injector" }),
    "Injector",
  );
});

test("whitespace is trimmed and blanks ignored", () => {
  assert.equal(
    holePurposeText({ holePurpose: "  Technology ", subPurpose: "   " }),
    "Technology",
  );
});

test("nothing recorded yields an empty string", () => {
  assert.equal(holePurposeText({}), "");
  assert.equal(holePurposeText({ holePurpose: null, subPurpose: null }), "");
});

test("free text is shown as acQuire holds it", () => {
  // Nothing is capitalised or rewritten here.
  assert.equal(
    holePurposeText({ holePurpose: "technology", subPurpose: "PRODUCER" }),
    "technology — PRODUCER",
  );
});

/* ------------------------------------------------------------------ */
/* Date                                                                */
/* ------------------------------------------------------------------ */

test("a real date is formatted", () => {
  assert.equal(holeStartDateText({ startDate: "2026-03-01" }), "2026-03-01");
});

test("a timestamp keeps only its date", () => {
  assert.equal(
    holeStartDateText({ startDate: "2026-03-01T08:00:00" }),
    "2026-03-01",
  );
});

test("text that is not a date is shown as written", () => {
  /*
   * The column is nvarchar in the view and acQuire has "~2019" and
   * "TBC" in it. formatDate turns those into a dash, which throws
   * away the only thing anybody recorded - and an approximate date is
   * worth more on a drilling record than a dash.
   */
  assert.equal(holeStartDateText({ startDate: "~2019" }), "~2019");
  assert.equal(holeStartDateText({ startDate: "TBC" }), "TBC");
  assert.equal(holeStartDateText({ startDate: " early 2019 " }), "early 2019");
});

test("nothing recorded yields an empty string, not a dash", () => {
  // The card itself decides what a blank looks like.
  assert.equal(holeStartDateText({}), "");
  assert.equal(holeStartDateText({ startDate: null }), "");
  assert.equal(holeStartDateText({ startDate: "   " }), "");
});
