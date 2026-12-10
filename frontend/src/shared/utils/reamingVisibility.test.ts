import { test } from "node:test";
import assert from "node:assert/strict";

import {
  isReamingApplicable,
  visibleInstructionSheets,
  REAMING_SHEET_SLUG,
} from "./reamingVisibility.ts";

/* ------------------------------------------------------------------ */
/* Whether the hole is reamed at all                                   */
/* ------------------------------------------------------------------ */

test("a hole marked for reaming gets the sheet", () => {
  assert.equal(isReamingApplicable(true), true);
});

test("a hole explicitly not reamed does not", () => {
  assert.equal(isReamingApplicable(false), false);
});

test("a record that never recorded the flag is not reamed", () => {
  /*
   * isReaming is optional on GeneralInfo, so a sheet saved before the
   * flag existed carries nothing here. Reading that as "unknown, so
   * show it" would put an empty reaming sheet in front of every old
   * record - the reaming depth and diameter were never filled in on
   * those either.
   */
  assert.equal(isReamingApplicable(undefined), false);
  assert.equal(isReamingApplicable(null), false);
});

/* ------------------------------------------------------------------ */
/* The instruction sheet buttons                                       */
/* ------------------------------------------------------------------ */

const SHEETS = [
  { slug: "drilling-instruction", label: "Drilling" },
  { slug: REAMING_SHEET_SLUG, label: "Reaming" },
  { slug: "tubing-instruction", label: "Tubing" },
  { slug: "completion-instruction", label: "Completion" },
] as const;

test("a reamed hole keeps all four sheets, in order", () => {
  assert.deepEqual(
    visibleInstructionSheets(SHEETS, true).map((sheet) => sheet.slug),
    [
      "drilling-instruction",
      "reaming-instruction",
      "tubing-instruction",
      "completion-instruction",
    ],
  );
});

test("an unreamed hole loses only the reaming sheet", () => {
  assert.deepEqual(
    visibleInstructionSheets(SHEETS, false).map((sheet) => sheet.slug),
    [
      "drilling-instruction",
      "tubing-instruction",
      "completion-instruction",
    ],
  );
});

test("a record with no flag loses it too", () => {
  assert.equal(visibleInstructionSheets(SHEETS, undefined).length, 3);
  assert.equal(visibleInstructionSheets(SHEETS, null).length, 3);
});

test("the other entries keep everything hanging off them", () => {
  // The filter decides which slugs survive, not what each one carries.
  const visible = visibleInstructionSheets(SHEETS, false);

  assert.deepEqual(visible[0], {
    slug: "drilling-instruction",
    label: "Drilling",
  });
});

test("an empty list stays empty rather than throwing", () => {
  assert.deepEqual(visibleInstructionSheets([], true), []);
  assert.deepEqual(visibleInstructionSheets([], false), []);
});

test("the caller's list is never mutated", () => {
  /*
   * INSTRUCTION_SHEETS is a module-level constant shared by every
   * render of General Info. Filtering it in place would permanently
   * drop Reaming for the whole session the first time an unreamed
   * hole was applied.
   */
  const sheets = [...SHEETS];

  visibleInstructionSheets(sheets, false);

  assert.equal(sheets.length, 4);
});

/* ------------------------------------------------------------------ */
/* The sidebar's Planning folder                                       */
/* ------------------------------------------------------------------ */

/*
 * The rail's children are a different shape from the General Info
 * buttons: they carry a labelKey, and the one that is not hole-scoped
 * carries a path instead of a slug. The same filter drives both, so
 * the menu and the buttons cannot disagree about whether a hole has a
 * reaming sheet.
 */
const PLANNING = [
  { labelKey: "nav.generalInfo", path: "/general-info" },
  { labelKey: "nav.drilling", slug: "drilling-instruction" },
  { labelKey: "nav.reaming", slug: REAMING_SHEET_SLUG },
  { labelKey: "nav.tubing", slug: "tubing-instruction" },
  { labelKey: "nav.completion", slug: "completion-instruction" },
];

test("a reamed hole keeps the whole Planning folder", () => {
  assert.equal(visibleInstructionSheets(PLANNING, true).length, 5);
});

test("an unreamed hole loses Reaming from the rail", () => {
  assert.deepEqual(
    visibleInstructionSheets(PLANNING, false).map((entry) => entry.labelKey),
    ["nav.generalInfo", "nav.drilling", "nav.tubing", "nav.completion"],
  );
});

test("with no hole applied the rail hides Reaming too", () => {
  /*
   * There is no flag to read until a hole is applied, and the menu is
   * shorter until the hole says it is reamed.
   */
  assert.equal(visibleInstructionSheets(PLANNING, undefined).length, 4);
  assert.equal(visibleInstructionSheets(PLANNING, null).length, 4);
});

test("General Info survives every filtering, flag or no flag", () => {
  /*
   * It is the entry that is not hole-scoped, and it is where a hole
   * gets applied. Losing it would leave no way to set isReaming in
   * the first place.
   */
  for (const flag of [true, false, null, undefined]) {
    const visible = visibleInstructionSheets(PLANNING, flag);

    assert.ok(
      visible.some((entry) => entry.labelKey === "nav.generalInfo"),
      `General Info was dropped for ${String(flag)}`,
    );
  }
});

test("an entry with no slug at all is never mistaken for Reaming", () => {
  // A path-only child has no slug to compare; it must still survive.
  assert.equal(
    visibleInstructionSheets([{ path: "/general-info" }], false).length,
    1,
  );
});
