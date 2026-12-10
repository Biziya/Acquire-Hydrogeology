import { test } from "node:test";
import assert from "node:assert/strict";

import {
  allLengthsOfKind,
  casingLengthOptions,
  capLengthOptions,
  defaultCasingLength,
} from "./casingLengthOptions.ts";

/* HG_REF_CasingLength as the database actually holds it. */
const ROWS = [
  { id: "KNK_1_0", supplier: "KNK", lengthM: 1.0, kind: "casing" },
  { id: "KNK_1_4", supplier: "KNK", lengthM: 1.4, kind: "casing" },
  { id: "KNK_2_0", supplier: "KNK", lengthM: 2.0, kind: "casing" },
  { id: "KNK_2_8", supplier: "KNK", lengthM: 2.8, kind: "casing" },
  { id: "KNK_5_73", supplier: "KNK", lengthM: 5.73, kind: "casing" },
  { id: "SCREEN_5_66", supplier: "Stüwa", lengthM: 5.66, kind: "screen" },
  { id: "STUWA_1_0", supplier: "Stüwa", lengthM: 1.0, kind: "casing" },
  { id: "STUWA_1_4", supplier: "Stüwa", lengthM: 1.4, kind: "casing" },
  { id: "STUWA_2_0", supplier: "Stüwa", lengthM: 2.0, kind: "casing" },
  { id: "STUWA_2_8", supplier: "Stüwa", lengthM: 2.8, kind: "casing" },
  { id: "STUWA_5_7", supplier: "Stüwa", lengthM: 5.7, kind: "casing" },
];

test("each supplier gets its own joint length", () => {
  /*
   * The point of the change. Stuewa casing is 5.70 and KNK's is 5.73.
   * The hardcoded list held only 5.73, so a Stuewa-cased hole was out
   * by 3 cm a joint.
   */
  assert.deepEqual(casingLengthOptions(ROWS, "casing", "Stüwa"), [
    1, 1.4, 2, 2.8, 5.7,
  ]);

  assert.deepEqual(casingLengthOptions(ROWS, "casing", "KNK"), [
    1, 1.4, 2, 2.8, 5.73,
  ]);
});

test("the kinds do not mix", () => {
  // 5.66 is a screen length and must not appear among casing joints.
  assert.ok(!casingLengthOptions(ROWS, "casing", "Stüwa").includes(5.66));
  assert.deepEqual(casingLengthOptions(ROWS, "screen", "Stüwa"), [5.66]);
});

test("an unknown supplier gets every length of that kind", () => {
  /*
   * An over-long list is recoverable; an empty one stops work. The
   * supplier is free text on one table and an id on the other, so a
   * mismatch is a question of when, not if.
   */
  assert.deepEqual(casingLengthOptions(ROWS, "casing", "Someone Else"), [
    1, 1.4, 2, 2.8, 5.7, 5.73,
  ]);
});

test("no supplier yet gets every length of that kind", () => {
  assert.equal(casingLengthOptions(ROWS, "casing", null).length, 6);
  assert.equal(casingLengthOptions(ROWS, "casing", "").length, 6);
  assert.equal(allLengthsOfKind(ROWS, "casing").length, 6);
});

test("supplier matching ignores case and spacing", () => {
  assert.deepEqual(
    casingLengthOptions(ROWS, "casing", "  stüwa "),
    [1, 1.4, 2, 2.8, 5.7],
  );
});

test("two suppliers making the same length is one choice", () => {
  // Both make a 2.00 m joint; the person picking sees one 2.00.
  const all = casingLengthOptions(ROWS, "casing", null);

  assert.equal(all.filter((length) => length === 2).length, 1);
});

test("a kind nobody stocks yields an empty list", () => {
  // Until a cap row is added to the table.
  assert.deepEqual(casingLengthOptions(ROWS, "cap", "KNK"), []);
});

test("junk rows are skipped", () => {
  const messy = [
    { supplier: "KNK", lengthM: null, kind: "casing" },
    { supplier: "KNK", lengthM: 0, kind: "casing" },
    { supplier: "KNK", lengthM: 3, kind: "casing" },
  ];

  assert.deepEqual(casingLengthOptions(messy, "casing", "KNK"), [3]);
});

/* ------------------------------------------------------------------ */
/* The default for a new joint                                         */
/* ------------------------------------------------------------------ */

test("the longest joint is the default", () => {
  /*
   * It is the one actually run down the hole; the short ones make up
   * the remainder at the bottom.
   */
  assert.equal(defaultCasingLength([1, 1.4, 2, 2.8, 5.7]), 5.7);
});

test("nothing stocked yields no default, rather than a made-up number", () => {
  assert.equal(defaultCasingLength([]), null);
});

test("head and bottom cap types do not mix and filter suppliers", () => {
  const caps = [
    {supplier: "KNK", kind: "bottomCap", lengthM: 0.15},
    {supplier: "STÜWA", kind: "headCap", lengthM: 0.20},
    {supplier: "KNK", kind: "cap", lengthM: 0.10},
  ];
  assert.deepEqual(capLengthOptions(caps, "bottomCap", "KNK"), [0.15]);
  assert.deepEqual(capLengthOptions(caps, "headCap", "STÜWA"), [0.20]);
});
test("legacy cap is used only before a particular cap kind exists", () => {
  const caps = [
    {supplier: "KNK", kind: "cap", lengthM: 0.15},
    {supplier: "STÜWA", kind: "headCap", lengthM: 0.20},
  ];
  assert.deepEqual(capLengthOptions(caps, "bottomCap", "KNK"), [0.15]);
  assert.deepEqual(capLengthOptions(caps, "headCap", "STÜWA"), [0.20]);
});
