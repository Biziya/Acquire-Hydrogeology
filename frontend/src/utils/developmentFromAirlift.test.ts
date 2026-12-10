import { test } from "node:test";
import assert from "node:assert/strict";

import {
  developmentFromAirlift,
  developmentTypeOf,
  isWorthCopying,
} from "./developmentFromAirlift.ts";

import type { AirliftStep } from "../types/airlift.types";

function step(
  sequence: number,
  overrides: Partial<AirliftStep> = {},
): AirliftStep {
  return {
    id: `s${sequence}`,
    airliftReportId: "A1",
    sequence,
    kind: "start",
    label: "",
    fromTime: "08:00:00",
    pressureBar: null,
    ph: null,
    ecMsCm: null,
    temperatureC: null,
    timeMinutes: null,
    flowRateM3h: null,
    waterQuality: "",
    sampleNumber: "",
    observation: "",
    ...overrides,
  };
}

const STEPS = [
  step(1, { fromTime: "08:00:00", label: "Air", pressureBar: 6, flowRateM3h: 12 }),
  step(2, { fromTime: "09:30:00", label: "Pumping", pressureBar: 8, flowRateM3h: 15 }),
  step(3, { fromTime: "11:00:00", label: "Stop", kind: "stop", flowRateM3h: 0 }),
];

/* ------------------------------------------------------------------ */
/* What carries over                                                   */
/* ------------------------------------------------------------------ */

test("every airlift row becomes a development row", () => {
  assert.equal(developmentFromAirlift(STEPS, "2026-07-12").length, 3);
});

test("the measured values carry over", () => {
  const rows = developmentFromAirlift(STEPS, "2026-07-12");

  assert.equal(rows[1].pressureBar, 8);
  assert.equal(rows[1].flowRateM3h, 15);
  assert.equal(rows[1].developmentType, "Pumping");
});

test("pH, EC and temperature are copied from each Airlift row", () => {
  const rows = developmentFromAirlift([
    step(1, { ph: 7.2, ecMsCm: 1.25, temperatureC: 23.8 }),
    step(2, { ph: null, ecMsCm: null, temperatureC: null }),
  ], "2026-07-12");
  assert.equal(rows[0].ph, 7.2);
  assert.equal(rows[0].ecMsCm, 1.25);
  assert.equal(rows[0].temperatureC, 23.8);
  assert.equal(rows[1].ph, null);
  assert.equal(rows[1].ecMsCm, null);
  assert.equal(rows[1].temperatureC, null);
});

test("a row containing only a water measurement is copied", () => {
  const onlyMeasurement = step(1, { fromTime: "", ph: 7 });
  assert.equal(isWorthCopying(onlyMeasurement), true);
});

test("the header date is put on every row", () => {
  /*
   * The airlift sheet carries one date for the whole run; the
   * development table asks for one per row.
   */
  const rows = developmentFromAirlift(STEPS, "2026-07-12");

  assert.ok(rows.every((row) => row.date === "2026-07-12"));
});

test("a row's end time is the next row's start", () => {
  /*
   * The airlift sheet stores only the start of each row - Excel has
   * D36 = C38 - so the end has to be read off the row below.
   */
  const rows = developmentFromAirlift(STEPS, "2026-07-12");

  assert.equal(rows[0].startTime, "08:00:00");
  assert.equal(rows[0].endTime, "09:30:00");
  assert.equal(rows[1].endTime, "11:00:00");
});

test("the last row has no end time, rather than an invented one", () => {
  /*
   * The airlift sheet genuinely does not record when the final step
   * stopped. Leaving it blank is honest; guessing is not.
   */
  const rows = developmentFromAirlift(STEPS, "2026-07-12");

  assert.equal(rows[2].endTime, null);
});

test("rows are renumbered from one, in sequence order", () => {
  const jumbled = [STEPS[2], STEPS[0], STEPS[1]];

  const rows = developmentFromAirlift(jumbled, "2026-07-12");

  assert.deepEqual(rows.map((row) => row.sequence), [1, 2, 3]);
  assert.equal(rows[0].developmentType, "Air");
});

test("what the airlift sheet does not record is left blank", () => {
  // Column depth and decenter are not on that sheet; unfilled measurements remain null.
  const row = developmentFromAirlift(STEPS, "2026-07-12")[0];

  assert.equal(row.columnDepthM, null);
  assert.equal(row.ecMsCm, null);
  assert.equal(row.ph, null);
  assert.equal(row.temperatureC, null);
  assert.equal(row.decenterM, null);
});

test("no header date leaves the date blank, not today's", () => {
  const rows = developmentFromAirlift(STEPS, null);

  assert.ok(rows.every((row) => row.date === null));
});

/* ------------------------------------------------------------------ */
/* Which rows are worth copying                                        */
/* ------------------------------------------------------------------ */

test("an empty line on the paper sheet is not a development run", () => {
  /*
   * Copying blanks would fill the development table with rows that
   * then have to be deleted one by one.
   */
  const blank = step(4, {
    fromTime: "",
    pressureBar: null,
    flowRateM3h: null,
    waterQuality: "",
  });

  assert.equal(isWorthCopying(blank), false);
  assert.equal(developmentFromAirlift([...STEPS, blank], null).length, 3);
});

test("a row with any one value recorded is worth copying", () => {
  assert.equal(isWorthCopying(step(1, { fromTime: "08:00:00" })), true);
  assert.equal(
    isWorthCopying(step(1, { fromTime: "", pressureBar: 6 })),
    true,
  );
  assert.equal(
    isWorthCopying(step(1, { fromTime: "", waterQuality: "clear" })),
    true,
  );
});

test("a flow rate of zero still counts as recorded", () => {
  // 0 m3/h at a stop step is a reading, not a blank.
  assert.equal(
    isWorthCopying(step(1, { fromTime: "", flowRateM3h: 0 })),
    true,
  );
});

test("a blank row between two full ones does not break the end times", () => {
  /*
   * Blanks are dropped before the end times are worked out, so a gap
   * on the paper sheet does not leave a row ending at nothing.
   */
  const withGap = [
    STEPS[0],
    step(2, { fromTime: "", pressureBar: null, flowRateM3h: null }),
    step(3, { fromTime: "10:00:00", label: "Pumping" }),
  ];

  const rows = developmentFromAirlift(withGap, null);

  assert.equal(rows.length, 2);
  assert.equal(rows[0].endTime, "10:00:00");
});

/* ------------------------------------------------------------------ */
/* Naming the row                                                      */
/* ------------------------------------------------------------------ */

test("the row's own label names it", () => {
  assert.equal(developmentTypeOf(step(1, { label: "Air lift" })), "Air lift");
});

test("an unlabelled row falls back to its kind", () => {
  // "stop" is still more use than a blank.
  assert.equal(developmentTypeOf(step(1, { label: "", kind: "stop" })), "stop");
  assert.equal(developmentTypeOf(step(1, { label: "  " })), "start");
});


test("empty Airlift sheet yields no automatic Development rows", () => {
  assert.deepEqual(developmentFromAirlift([], null), []);
});

test("automatic projection does not modify the source Airlift steps", () => {
  const input = [step(2, { fromTime: "09:00:00" }), step(1, { fromTime: "08:00:00" })];
  const before = structuredClone(input);
  const result = developmentFromAirlift(input, null);

  assert.deepEqual(input, before);
  assert.equal(result[0].startTime, "08:00:00");
  assert.equal(result[1].startTime, "09:00:00");
});
