import { test } from "node:test";
import assert from "node:assert/strict";

import {
  buildCasingSegments,
  referenceDiameterOf,
  screenCallouts,
  tubeWidthFor,
  MIN_TUBE_WIDTH,
} from "./casingString.ts";

import type { CasingEquipment } from "#shared/types/common.types.ts";
import type { TubingInterval } from "../../../types/tubingInstruction.types.ts";

/* ------------------------------------------------------------------ */
/* Fixtures                                                            */
/* ------------------------------------------------------------------ */

const equipment: CasingEquipment[] = [
  { id: "CAP", nameEn: "Bottom cap", nameMn: "", caseType: "BottomCap", category: "BottomCap" },
  { id: "SCR", nameEn: "Screen", nameMn: "", caseType: "Screen", category: "Screen" },
  { id: "PVC", nameEn: "Casing", nameMn: "", caseType: "LowerCasing", category: "Casing" },
  { id: "XO", nameEn: "Crossover", nameMn: "", caseType: "Crossover", category: "Crossover" },
];

function interval(
  id: string,
  sequence: number,
  length: number,
  tubeTypeId: string | null,
  diameter: number | null = null,
  hasCentralizer = false,
): TubingInterval {
  return {
    id,
    drillHoleId: "H1",
    sequence,
    length,
    diameter,
    totalLength: null,
    tubeTypeId,
    hasCentralizer,
  };
}

/** 100 m of string: 40 m casing over 50 m screen over 10 m of casing. */
const string100 = [
  interval("a", 1, 10, "PVC"),
  interval("b", 2, 50, "SCR"),
  interval("c", 3, 40, "PVC"),
];

const geometry = {
  casingEquipments: equipment,
  tubingBottomDepth: 100,
  boreholeBottomY: 650,
  boreholeHeight: 630,
};

/* ------------------------------------------------------------------ */
/* Stacking                                                            */
/* ------------------------------------------------------------------ */

test("the string stacks upwards from the bottom of the borehole", () => {
  const segments = buildCasingSegments({ intervals: string100, ...geometry });

  // Sequence 1 is run first, so it sits at the bottom.
  assert.equal(segments[0].row.id, "a");
  assert.equal(segments[0].y + segments[0].height, 650);

  // Each segment's head is the next one's foot: no gaps, no overlap.
  assert.equal(segments[1].y + segments[1].height, segments[0].y);
  assert.equal(segments[2].y + segments[2].height, segments[1].y);
});

test("segments are scaled against the tubing bottom depth", () => {
  const segments = buildCasingSegments({ intervals: string100, ...geometry });

  // 50 m of a 100 m string over a 630px borehole is 315px.
  assert.equal(segments[1].height, 315);
});

test("depths run from the tubing bottom up to the surface", () => {
  const segments = buildCasingSegments({ intervals: string100, ...geometry });

  assert.equal(segments[0].bottomMeter, 100);
  assert.equal(segments[0].topMeter, 90);

  assert.equal(segments[1].bottomMeter, 90);
  assert.equal(segments[1].topMeter, 40);

  assert.equal(segments[2].bottomMeter, 40);
  assert.equal(segments[2].topMeter, 0);
});

test("intervals out of sequence order are still stacked correctly", () => {
  const shuffled = [string100[2], string100[0], string100[1]];

  const segments = buildCasingSegments({ intervals: shuffled, ...geometry });

  assert.deepEqual(
    segments.map((segment) => segment.row.id),
    ["a", "b", "c"],
  );
});

test("a very short joint is still drawn", () => {
  // A 0.15 m bottom cap on a 100 m string is under a pixel.
  const segments = buildCasingSegments({
    intervals: [interval("cap", 1, 0.15, "CAP")],
    ...geometry,
  });

  assert.ok(segments[0].height >= 4);
});

test("a string with no bottom depth does not divide by zero", () => {
  const segments = buildCasingSegments({
    intervals: string100,
    ...geometry,
    tubingBottomDepth: 0,
  });

  for (const segment of segments) {
    assert.ok(Number.isFinite(segment.height));
    assert.ok(segment.height > 0);
  }
});

test("the shape is resolved once, on the segment", () => {
  const segments = buildCasingSegments({ intervals: string100, ...geometry });

  assert.deepEqual(
    segments.map((segment) => segment.shape),
    ["casing", "screen", "casing"],
  );
});

test("equipment that is no longer in the reference list draws as unknown", () => {
  const segments = buildCasingSegments({
    intervals: [interval("a", 1, 10, "DELETED")],
    ...geometry,
  });

  assert.equal(segments[0].shape, "unknown");
});

/* ------------------------------------------------------------------ */
/* Widths                                                              */
/* ------------------------------------------------------------------ */

test("the reference diameter is the widest interval", () => {
  assert.equal(
    referenceDiameterOf([
      interval("a", 1, 10, "PVC", 80),
      interval("b", 2, 10, "PVC", 125),
    ]),
    125,
  );
});

test("a string with no diameters falls back rather than dividing by zero", () => {
  assert.equal(referenceDiameterOf(string100), 100);
  assert.equal(referenceDiameterOf([]), 100);
});

test("width is proportional to diameter", () => {
  const half = tubeWidthFor({
    shape: "casing",
    diameter: 50,
    referenceDiameter: 100,
    tubingWidth: 24,
  });

  assert.equal(half, 12);
});

test("a very narrow pipe still reads as a pipe", () => {
  const sliver = tubeWidthFor({
    shape: "casing",
    diameter: 1,
    referenceDiameter: 1000,
    tubingWidth: 24,
  });

  assert.equal(sliver, MIN_TUBE_WIDTH);
});

test("without a diameter the shape's own width stands in", () => {
  const plain = tubeWidthFor({
    shape: "casing",
    diameter: null,
    referenceDiameter: 100,
    tubingWidth: 24,
  });

  // A crossover and a centraliser stand proud of the string.
  const crossover = tubeWidthFor({
    shape: "wideCasing",
    diameter: null,
    referenceDiameter: 100,
    tubingWidth: 24,
  });

  assert.equal(plain, 24);
  assert.equal(crossover, 32);
});

test("a zero diameter is treated as absent, not as a zero-width pipe", () => {
  assert.equal(
    tubeWidthFor({
      shape: "casing",
      diameter: 0,
      referenceDiameter: 100,
      tubingWidth: 24,
    }),
    24,
  );
});

/* ------------------------------------------------------------------ */
/* Screen callouts                                                     */
/* ------------------------------------------------------------------ */

test("start and end mark the two ends of the screened section", () => {
  const segments = buildCasingSegments({ intervals: string100, ...geometry });
  const callouts = screenCallouts(segments);

  assert.equal(callouts.length, 2);

  assert.equal(callouts[0].kind, "start");
  assert.equal(callouts[0].value, 90);

  /*
   * End is the TOP of the screen - 40 m - read off the bottom edge of
   * the casing joint above it. The Completion sheet used to read that
   * joint's own top instead and reported 0 m here.
   */
  assert.equal(callouts[1].kind, "end");
  assert.equal(callouts[1].value, 40);
});

test("the callouts sit on the edges the screen actually occupies", () => {
  const segments = buildCasingSegments({ intervals: string100, ...geometry });
  const callouts = screenCallouts(segments);

  const screen = segments[1];

  assert.equal(callouts[0].y, screen.y + screen.height);
  assert.equal(callouts[1].y, screen.y);
});

test("a screen split across several joints is reported as one span", () => {
  const segments = buildCasingSegments({
    intervals: [
      interval("a", 1, 10, "PVC"),
      interval("b", 2, 25, "SCR"),
      interval("c", 3, 25, "SCR"),
      interval("d", 4, 40, "PVC"),
    ],
    ...geometry,
  });

  const callouts = screenCallouts(segments);

  assert.equal(callouts.length, 2);
  assert.equal(callouts[0].value, 90);
  assert.equal(callouts[1].value, 40);
});

test("a string with no screen has no callouts", () => {
  const segments = buildCasingSegments({
    intervals: [interval("a", 1, 100, "PVC")],
    ...geometry,
  });

  assert.deepEqual(screenCallouts(segments), []);
});

test("a screen running to the top of the string has a start but no end", () => {
  const segments = buildCasingSegments({
    intervals: [interval("a", 1, 10, "PVC"), interval("b", 2, 90, "SCR")],
    ...geometry,
  });

  const callouts = screenCallouts(segments);

  assert.equal(callouts.length, 1);
  assert.equal(callouts[0].kind, "start");
});

/* ------------------------------------------------------------------ */
/* The two sheets agree                                                */
/* ------------------------------------------------------------------ */

test("both sheets derive the same string from the same intervals", () => {
  /*
   * The Tubing and Completion diagrams pass the same borehole box but
   * differ in where that box sits on the page. The string itself must
   * not depend on anything else, which is what makes the two drawings
   * identical.
   */
  const intervals = [
    interval("a", 1, 0.15, "CAP", 113),
    interval("b", 2, 50, "SCR", 113, true),
    interval("c", 3, 20, "XO", 140),
    interval("d", 4, 29.85, "PVC", 140),
  ];

  const fromTubing = buildCasingSegments({ intervals, ...geometry });

  const fromCompletion = buildCasingSegments({
    intervals: [...intervals].reverse(),
    ...geometry,
  });

  assert.deepEqual(fromTubing, fromCompletion);

  assert.deepEqual(
    screenCallouts(fromTubing),
    screenCallouts(fromCompletion),
  );

  const reference = referenceDiameterOf(intervals);

  assert.deepEqual(
    fromTubing.map((segment) =>
      tubeWidthFor({
        shape: segment.shape,
        diameter: segment.row.diameter,
        referenceDiameter: reference,
        tubingWidth: 24,
      }),
    ),
    fromCompletion.map((segment) =>
      tubeWidthFor({
        shape: segment.shape,
        diameter: segment.row.diameter,
        referenceDiameter: reference,
        tubingWidth: 24,
      }),
    ),
  );
});
