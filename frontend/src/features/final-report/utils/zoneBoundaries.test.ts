import { test } from "node:test";
import assert from "node:assert/strict";

import { deriveZoneBoundaries, plannedTop } from "./zoneBoundaries.ts";

/** A realistic stack, deepest first: gravel, clay, cement, gel cement. */
const materials = [
  { materialType: "gravel", fromDepth: 104, toDepth: 160 },
  { materialType: "clay", fromDepth: 100, toDepth: 104 },
  { materialType: "cement", fromDepth: 98, toDepth: 100 },
  { materialType: "gelCement", fromDepth: 5, toDepth: 98 },
];

test("the planned top is the shallowest depth that material reaches", () => {
  assert.equal(plannedTop(materials, "gravel"), 104);
  assert.equal(plannedTop(materials, "clay"), 100);
});

test("gel cement does not count as cement", () => {
  /*
   * The regression this exists for: a substring search for "cement"
   * matched "Gel cement d1.5" too, so the cement plug's top was pulled
   * up to 5 m. The gel zone collapsed to nothing and the cement plug
   * swallowed ninety metres that were never cement.
   */
  assert.equal(plannedTop(materials, "cement"), 98);
  assert.equal(plannedTop(materials, "gelCement"), 5);
});

test("several zones of one material report the shallowest", () => {
  assert.equal(
    plannedTop(
      [
        { materialType: "cement", fromDepth: 90, toDepth: 100 },
        { materialType: "cement", fromDepth: 20, toDepth: 30 },
      ],
      "cement",
    ),
    20,
  );
});

test("a material that was never placed has no top", () => {
  assert.equal(plannedTop(materials, "sand"), null);
  assert.equal(plannedTop([], "cement"), null);
});

test("a zone with no depths entered yet is ignored", () => {
  assert.equal(
    plannedTop([{ materialType: "clay", fromDepth: null, toDepth: null }], "clay"),
    null,
  );
});

test("what was logged beats what was instructed", () => {
  const boundaries = deriveZoneBoundaries({
    report: {
      cementPlugTopM: 97.2,
      clayPlugTopM: 99.4,
      gravelTopM: 103.8,
      topScreenRealisedM: 110.5,
      bottomScreenRealisedM: 158.9,
    },
    materials,
    screenTopDepth: 110,
    screenBottomDepth: 159,
  });

  assert.deepEqual(boundaries, {
    cementPlugTop: 97.2,
    clayTop: 99.4,
    gravelTop: 103.8,
    screenTop: 110.5,
    screenBottom: 158.9,
  });
});

test("without a completion run the instruction stands in", () => {
  const boundaries = deriveZoneBoundaries({
    report: null,
    materials,
    screenTopDepth: 110,
    screenBottomDepth: 159,
  });

  assert.deepEqual(boundaries, {
    cementPlugTop: 98,
    clayTop: 100,
    gravelTop: 104,
    screenTop: 110,
    screenBottom: 159,
  });
});

test("the screen falls back to the tubing instruction", () => {
  /*
   * The gravel pack's foot is the screen, so without this fallback its
   * theoretical weight was blank on every well still being drilled.
   */
  const boundaries = deriveZoneBoundaries({
    report: {
      cementPlugTopM: 97.2,
      topScreenRealisedM: null,
      bottomScreenRealisedM: null,
    },
    materials,
    screenTopDepth: 110,
    screenBottomDepth: 159,
  });

  assert.equal(boundaries.screenTop, 110);
  assert.equal(boundaries.screenBottom, 159);
});

test("a hole with nothing recorded has no boundaries at all", () => {
  assert.deepEqual(deriveZoneBoundaries({ report: null }), {
    cementPlugTop: null,
    clayTop: null,
    gravelTop: null,
    screenTop: null,
    screenBottom: null,
  });
});
