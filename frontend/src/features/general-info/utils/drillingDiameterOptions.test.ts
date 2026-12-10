import { test } from "node:test";
import assert from "node:assert/strict";

import {
  drillingDiameterOptions,
  usageAllows,
} from "./drillingDiameterOptions.ts";

/* HG_DrillingDiameter as the database actually holds it. */
const ROWS = [
  { id: "1", diameter: "4 3/4", diameterMm: 120.65, usage: "drilling" },
  { id: "2", diameter: "6 3/4", diameterMm: 171.45, usage: "both" },
  { id: "3", diameter: "8 1/2", diameterMm: 215.9, usage: "both" },
  { id: "4", diameter: "12 1/4", diameterMm: 311.15, usage: "both" },
  { id: "5", diameter: "4 1/2", diameterMm: 114.3, usage: "reaming" },
];

test("a drilling-only size is offered for drilling, not reaming", () => {
  assert.equal(usageAllows("drilling", "drilling"), true);
  assert.equal(usageAllows("drilling", "reaming"), false);
});

test("a reaming-only size is offered for reaming, not drilling", () => {
  assert.equal(usageAllows("reaming", "reaming"), true);
  assert.equal(usageAllows("reaming", "drilling"), false);
});

test("both belongs in either list", () => {
  assert.equal(usageAllows("both", "drilling"), true);
  assert.equal(usageAllows("both", "reaming"), true);
});

test("usage is matched whatever its casing or spacing", () => {
  assert.equal(usageAllows(" Reaming ", "reaming"), true);
  assert.equal(usageAllows("BOTH", "drilling"), true);
});

test("a row with no usage recorded is offered in both", () => {
  /*
   * More likely an old row than a mistake, and hiding it would
   * quietly shorten a list somebody relies on.
   */
  assert.equal(usageAllows(null, "drilling"), true);
  assert.equal(usageAllows("", "reaming"), true);
  assert.equal(usageAllows(undefined, "reaming"), true);
});

/* ------------------------------------------------------------------ */
/* The two lists                                                       */
/* ------------------------------------------------------------------ */

test("the drilling list holds the bit sizes", () => {
  assert.deepEqual(
    drillingDiameterOptions(ROWS, "drilling").map((o) => o.label),
    ["4 3/4", "6 3/4", "8 1/2", "12 1/4"],
  );
});

test("the reaming list holds the reaming sizes, and not the bit-only one", () => {
  /*
   * The bug this fixes: both lists showed the drilling four, so
   * 4 1/2 could not be picked and 4 3/4 wrongly could.
   */
  const reaming = drillingDiameterOptions(ROWS, "reaming").map((o) => o.label);

  assert.deepEqual(reaming, ["6 3/4", "8 1/2", "12 1/4", "4 1/2"]);
  assert.ok(!reaming.includes("4 3/4"));
});

test("the value is millimetres, so the report mappers can read it", () => {
  /*
   * They put value through Number(). "8 1/2" is NaN; 215.9 is a
   * diameter. The millimetre figure is already on the row.
   */
  const option = drillingDiameterOptions(ROWS, "drilling").find(
    (o) => o.label === "8 1/2",
  );

  assert.equal(option?.value, "215.9");
  assert.equal(option?.unit, "mm");
  assert.equal(Number(option?.value), 215.9);
});

test("the id is kept, because it is what the hole stores", () => {
  // HG_GeneralInfo.DiameterId is a foreign key onto these rows.
  assert.equal(
    drillingDiameterOptions(ROWS, "drilling").find((o) => o.label === "8 1/2")
      ?.id,
    "3",
  );
});

test("a row with no millimetre figure is offered but adds no size", () => {
  /*
   * Honest for a row that stands for no size: it can be chosen, and
   * it contributes nothing to any calculation.
   */
  const rows = [
    { id: "6", diameter: "No Reaming", diameterMm: null, usage: "reaming" },
  ];

  const options = drillingDiameterOptions(rows, "reaming");

  assert.equal(options.length, 1);
  assert.equal(options[0].value, "");
  assert.equal(Number(options[0].value) || 0, 0);
});

test("an empty table yields an empty list rather than throwing", () => {
  assert.deepEqual(drillingDiameterOptions([], "drilling"), []);
});
