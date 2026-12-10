import { test } from "node:test";
import assert from "node:assert/strict";

import {
  UNLISTED_SIZE_SUFFIX,
  casingDiameterOptions,
  sizeValue,
} from "./casingDiameterOptions.ts";

/* HG_REF_TubingSize as the database actually holds it. */
const SIZES = [
  { id: "DN80", nominalDn: 80 },
  { id: "DN100", nominalDn: 100 },
  { id: "DN125", nominalDn: 125 },
  { id: "DN150", nominalDn: 150 },
  { id: "DN175", nominalDn: 175 },
];

test("every tubing size is offered", () => {
  /*
   * The point of the change: HG_REF_Diameter held only DN 100 and
   * DN 125, so DN 80, 150 and 175 could not be picked at all.
   */
  assert.deepEqual(
    casingDiameterOptions(SIZES).map((option) => option.value),
    ["80", "100", "125", "150", "175"],
  );
});

test("a DECIMAL size is compared as a plain number", () => {
  /*
   * NominalDn is DECIMAL, so 100 arrives as 100.000. The hole stores
   * a number and General Info compares as strings, so "100.000" would
   * match nothing and a well-filled hole would show an empty box.
   */
  assert.equal(sizeValue(100.0), "100");
  assert.equal(sizeValue("100.000"), "100");

  const options = casingDiameterOptions([{ id: "x", nominalDn: 100.0 }]);

  assert.equal(options[0].value, "100");
});

test("labels read as sizes", () => {
  assert.equal(casingDiameterOptions(SIZES)[0].label, "DN 80");
});

test("options are sorted by size, not by table order", () => {
  const jumbled = [
    { id: "c", nominalDn: 150 },
    { id: "a", nominalDn: 80 },
    { id: "b", nominalDn: 125 },
  ];

  assert.deepEqual(
    casingDiameterOptions(jumbled).map((option) => option.value),
    ["80", "125", "150"],
  );
});

test("a size already on the hole is always offered", () => {
  /*
   * A hole cased before that size was added to the table must not
   * lose its value the moment somebody opens the dropdown.
   */
  const options = casingDiameterOptions(SIZES, 110);

  assert.equal(options.length, 6);
  assert.equal(options[0].value, "110");
  assert.match(options[0].label, new RegExp(UNLISTED_SIZE_SUFFIX.trim()));
});

test("a size that is in the table is not duplicated", () => {
  assert.equal(casingDiameterOptions(SIZES, 125).length, 5);
  assert.equal(casingDiameterOptions(SIZES, "125").length, 5);
  assert.equal(casingDiameterOptions(SIZES, 125.0).length, 5);
});

test("no size on the hole adds nothing", () => {
  assert.equal(casingDiameterOptions(SIZES, null).length, 5);
  assert.equal(casingDiameterOptions(SIZES, undefined).length, 5);
  assert.equal(casingDiameterOptions(SIZES, "").length, 5);
});

test("junk rows are skipped rather than offered", () => {
  const messy = [
    { id: "a", nominalDn: 100 },
    { id: "b", nominalDn: null },
    { id: "c", nominalDn: 0 },
    { id: "d", nominalDn: 100 },
  ];

  assert.deepEqual(
    casingDiameterOptions(messy).map((option) => option.value),
    ["100"],
  );
});

test("an empty table still offers the hole's own size", () => {
  // So an unseeded table does not make the field unusable.
  const options = casingDiameterOptions([], 125);

  assert.equal(options.length, 1);
  assert.equal(options[0].value, "125");
});
