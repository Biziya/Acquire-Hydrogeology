import { test } from "node:test";
import assert from "node:assert/strict";

import {
  assignDiameters,
  diameterChoices,
  diameterForIndex,
  topReducerIndexOf,
} from "./tubingDiameters.ts";

import type { CasingEquipment } from "#shared/types/common.types.ts";
import type { TubingInterval } from "../types/tubingInstruction.types";

const EQUIPMENT = [
  { id: "up", caseType: "UpperCasing" },
  { id: "xo", caseType: "Crossover" },
  { id: "low", caseType: "LowerCasing" },
  { id: "scr", caseType: "Screen" },
  { id: "cap", caseType: "BottomCap" },
] as unknown as CasingEquipment[];

function row(sequence: number, tubeTypeId: string): TubingInterval {
  return {
    id: `r${sequence}`,
    sequence,
    tubeTypeId,
    length: 5,
    diameter: null,
  } as unknown as TubingInterval;
}

/* Bottom first: cap, lower, screen, lower, crossover, upper. */
const STRING = [
  row(1, "cap"),
  row(2, "low"),
  row(3, "scr"),
  row(4, "low"),
  row(5, "xo"),
  row(6, "up"),
];

const SIZES = { upper: 140, lower: 113 };

test("the topmost crossover is the reducer", () => {
  assert.equal(topReducerIndexOf(STRING, EQUIPMENT), 4);
});

test("a string with no crossover has no reducer", () => {
  assert.equal(topReducerIndexOf([row(1, "up")], EQUIPMENT), -1);
});

/* ------------------------------------------------------------------ */
/* Which side of the reducer a joint is on                             */
/* ------------------------------------------------------------------ */

test("above the reducer takes the upper size, below takes the lower", () => {
  assert.equal(diameterForIndex(5, 4, SIZES), 140);
  assert.equal(diameterForIndex(3, 4, SIZES), 113);
  assert.equal(diameterForIndex(0, 4, SIZES), 113);
});

test("the reducer itself takes the upper size", () => {
  /*
   * It is the joint the string steps down FROM, and the wider of the
   * two keeps it the widest thing on the sheet - which is what makes
   * it read as a step instead of making every other joint look thin.
   */
  assert.equal(diameterForIndex(4, 4, SIZES), 140);
});

test("with no reducer every joint takes the upper size", () => {
  // An injector is one diameter all the way down.
  assert.equal(diameterForIndex(0, -1, SIZES), 140);
  assert.equal(diameterForIndex(3, -1, SIZES), 140);
});

test("a missing size yields null, not a stand-in number", () => {
  /*
   * The caller reads null as "leave what is there". A 0 or a 100
   * would put a measurement on the sheet that nobody recorded.
   */
  assert.equal(diameterForIndex(5, 4, { upper: null, lower: 113 }), null);
  assert.equal(diameterForIndex(0, 4, { upper: 140, lower: undefined }), null);
  assert.equal(diameterForIndex(0, 4, { upper: 140, lower: 0 }), null);
});

/* ------------------------------------------------------------------ */
/* Filling the whole string in                                         */
/* ------------------------------------------------------------------ */

test("only the joints below the reducer take the lower size", () => {
  /*
   * The reported bug: setting a joint to Crossover changed what every
   * other joint was drawn as. One side should move, not both.
   */
  const filled = assignDiameters(STRING, EQUIPMENT, SIZES);
  const bySeq = new Map(filled.map((r) => [r.sequence, r.diameter]));

  assert.equal(bySeq.get(1), 113);
  assert.equal(bySeq.get(2), 113);
  assert.equal(bySeq.get(3), 113);
  assert.equal(bySeq.get(4), 113);
  assert.equal(bySeq.get(5), 140);
  assert.equal(bySeq.get(6), 140);
});

test("the reducer is never narrower than the string above it", () => {
  /*
   * The diagram draws each joint as diameter/widest. A reducer wider
   * than everything else is what the old literal 150 did, and it
   * redrew every 100 mm joint at two thirds width.
   */
  const filled = assignDiameters(STRING, EQUIPMENT, SIZES);
  const widest = Math.max(...filled.map((r) => Number(r.diameter) || 0));

  assert.equal(widest, 140);
  assert.equal(filled.find((r) => r.sequence === 5)?.diameter, 140);
});

test("the caller's order is kept, and only the diameter changes", () => {
  const reversed = [...STRING].reverse();
  const filled = assignDiameters(reversed, EQUIPMENT, SIZES);

  assert.deepEqual(
    filled.map((r) => r.sequence),
    reversed.map((r) => r.sequence),
  );
  assert.deepEqual(
    filled.map((r) => r.length),
    reversed.map((r) => r.length),
  );
});

test("a hole with no sizes recorded leaves every diameter alone", () => {
  const typed = STRING.map((r) => ({ ...r, diameter: 125 }));

  const filled = assignDiameters(typed, EQUIPMENT, {
    upper: null,
    lower: null,
  });

  assert.ok(filled.every((r) => r.diameter === 125));
});

test("only the half that has a size is filled in", () => {
  const typed = STRING.map((r) => ({ ...r, diameter: 125 }));

  const filled = assignDiameters(typed, EQUIPMENT, { upper: 140, lower: null });
  const bySeq = new Map(filled.map((r) => [r.sequence, r.diameter]));

  assert.equal(bySeq.get(6), 140);
  // Below the reducer there is nothing to fill in with, so it stands.
  assert.equal(bySeq.get(1), 125);
});

/* ------------------------------------------------------------------ */
/* The dropdown's choices                                              */
/* ------------------------------------------------------------------ */

test("choices come from the tubing size table, sorted", () => {
  const sizes = [{ nominalDn: 150 }, { nominalDn: 100 }, { nominalDn: 125 }];

  assert.deepEqual(diameterChoices(sizes, { upper: null, lower: null }), [
    100, 125, 150,
  ]);
});

test("the hole's own sizes are offered even if the table lacks them", () => {
  // A hole may use a size nobody has added to the table yet.
  assert.deepEqual(diameterChoices([{ nominalDn: 100 }], SIZES), [
    100, 113, 140,
  ]);
});

test("the value already on the row is always offered", () => {
  /*
   * A dropdown that cannot show what the row holds is worse than a
   * text box: picking anything would silently discard it.
   */
  assert.ok(
    diameterChoices([{ nominalDn: 100 }], SIZES, 219).includes(219),
  );
});

test("duplicates and junk are dropped", () => {
  const sizes = [
    { nominalDn: 100 },
    { nominalDn: 100 },
    { nominalDn: 0 },
    { nominalDn: null },
  ];

  assert.deepEqual(diameterChoices(sizes, { upper: 100, lower: null }), [100]);
});
