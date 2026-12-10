import { test } from "node:test";
import assert from "node:assert/strict";

import {
  deepestZoneBottom,
  diagramMaxDepth,
  holeBottomDepth,
  zonesForDrawing,
} from "./completionFillExtent.ts";

/* Numbers from the masterfile we looked at: the string ends at
 * 163.02 and the hole at 168.90, so 5.88 m of sump. */
const ZONES = [
  { id: "cement", fromDepth: 146.365, toDepth: 151.365 },
  { id: "clay", fromDepth: 151.365, toDepth: 154.365 },
  { id: "gravel", fromDepth: 157.365, toDepth: 163.02 },
];

/* ------------------------------------------------------------------ */
/* Where the hole ends                                                 */
/* ------------------------------------------------------------------ */

test("the reaming depth comes first", () => {
  // A reamed hole is deeper than the drilled one.
  assert.equal(holeBottomDepth(180, 168.9), 180);
});

test("the hole's own depth stands behind it", () => {
  assert.equal(holeBottomDepth(null, 168.9), 168.9);
  assert.equal(holeBottomDepth(undefined, 168.9), 168.9);
});

test("neither recorded yields null, not zero", () => {
  assert.equal(holeBottomDepth(null, null), null);
  assert.equal(holeBottomDepth(undefined, undefined), null);
});

test("a depth of zero is a reading, not a blank", () => {
  assert.equal(holeBottomDepth(0, 168.9), 0);
});

/* ------------------------------------------------------------------ */
/* Stretching the deepest zone                                         */
/* ------------------------------------------------------------------ */

test("the deepest zone reaches the hole bottom", () => {
  /*
   * The reported bug: the fill stopped at the tubing shoe and the
   * sump below it was left blank.
   */
  const drawn = zonesForDrawing(ZONES, 168.9);
  const gravel = drawn.find((zone) => zone.id === "gravel");

  assert.equal(gravel?.toDepth, 168.9);
  assert.equal(gravel?.fromDepth, 157.365);
});

test("only the deepest zone moves", () => {
  // The zones are stacked; moving another would overlap its neighbour.
  const drawn = zonesForDrawing(ZONES, 168.9);

  assert.deepEqual(
    drawn.filter((zone) => zone.id !== "gravel"),
    ZONES.filter((zone) => zone.id !== "gravel"),
  );
});

test("a zone already at the bottom is left alone", () => {
  const drawn = zonesForDrawing(ZONES, 163.02);

  assert.deepEqual(drawn, ZONES);
});

test("a zone recorded deeper than the hole is never shortened", () => {
  /*
   * That is a data problem worth seeing, not one to hide by trimming
   * the picture.
   */
  const drawn = zonesForDrawing(ZONES, 160);

  assert.equal(drawn.find((zone) => zone.id === "gravel")?.toDepth, 163.02);
});

test("an unknown hole bottom changes nothing", () => {
  assert.deepEqual(zonesForDrawing(ZONES, null), ZONES);
});

test("no zones at all is not an error", () => {
  assert.deepEqual(zonesForDrawing([], 168.9), []);
});

test("the stored values are not mutated", () => {
  /*
   * Display only. What somebody typed on the card is what the
   * database keeps.
   */
  const before = JSON.stringify(ZONES);

  zonesForDrawing(ZONES, 168.9);

  assert.equal(JSON.stringify(ZONES), before);
});

test("a zone stored the other way round is still extended", () => {
  // fromDepth may hold the deeper end; the deeper of the pair wins.
  const reversed = [{ id: "gravel", fromDepth: 163.02, toDepth: 157.365 }];

  const drawn = zonesForDrawing(reversed, 168.9);

  assert.equal(drawn[0].fromDepth, 168.9);
  assert.equal(drawn[0].toDepth, 157.365);
});

test("only one zone is extended when two share the deepest bottom", () => {
  // Otherwise both would be stretched and would overlap.
  const tied = [
    { id: "a", fromDepth: 150, toDepth: 163.02 },
    { id: "b", fromDepth: 155, toDepth: 163.02 },
  ];

  const drawn = zonesForDrawing(tied, 168.9);

  assert.equal(
    drawn.filter((zone) => Math.max(zone.fromDepth, zone.toDepth) === 168.9)
      .length,
    1,
  );
});

/* ------------------------------------------------------------------ */
/* The scale                                                           */
/* ------------------------------------------------------------------ */

test("the scale reaches the hole bottom", () => {
  /*
   * So the borehole is drawn to its real end even where nothing fills
   * it - otherwise the foot of the drawing means something different
   * from one hole to the next.
   */
  assert.equal(diagramMaxDepth(163.02, ZONES, 168.9), 168.9);
});

test("the scale still covers the tubing and the zones", () => {
  assert.equal(diagramMaxDepth(200, ZONES, 168.9), 200);
  assert.equal(deepestZoneBottom(ZONES), 163.02);
});

test("an empty sheet still has a scale", () => {
  // Never zero, which would divide by nothing.
  assert.equal(diagramMaxDepth(null, [], null), 1);
});
