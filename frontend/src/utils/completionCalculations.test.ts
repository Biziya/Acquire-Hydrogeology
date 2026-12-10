// Characterization tests: they pin today's behaviour ahead of a refactor.
// Expected values were captured by running the current code, not derived
// from what the code "should" do.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bagsByPhase,
  bulkDensity,
  deriveEntries,
  deriveRods,
  expectedWeightKg,
  findPhaseByName,
  firstTimeOfPhase,
  formatDateTime,
  formatHours,
  formatNumber,
  fromDateTimeLocalValue,
  hoursBetween,
  hoursByCategory,
  hoursByPhase,
  lastTimeOfPhase,
  minTopDepthOfPhase,
  phasesOfCategory,
  thickness,
  toDateTimeLocalValue,
  totalHoursByCategory,
  volumeLitres,
  weightByPhase,
} from "./completionCalculations.ts";
import type { CompletionPhase } from "#shared/types/common.types.ts";
import type {
  LogCompletionEntry,
  LogCompletionRod,
} from "../types/logCompletion.types.ts";

const entry = (
  id: string,
  fromDateTime: string | null,
  phaseId: string | null,
  extra: Partial<LogCompletionEntry> = {},
): LogCompletionEntry => ({
  id,
  logCompletionId: "L",
  sequence: 1,
  fromDateTime,
  depthBottom: null,
  depthTop: null,
  phaseId,
  bags: null,
  weightKg: null,
  comment: "",
  ...extra,
});

// Unordered on purpose: entry 3 has no start time, entry 5 has no phase.
const ENTRIES = [
  entry("1", "2024-01-01T08:00:00", "A", { bags: 2, weightKg: 50, depthTop: 30 }),
  entry("2", "2024-01-01T09:30:00", "B", { weightKg: 10 }),
  entry("3", null, "A", { bags: 3, depthTop: 12.5 }),
  entry("4", "2024-01-01T12:00:00", "A", { weightKg: 7, depthTop: Number.NaN }),
  entry("5", "2024-01-01T13:00:00", null, { bags: 1 }),
];
const DERIVED = deriveEntries(ENTRIES);

const PHASES: CompletionPhase[] = [
  { id: "A", name: "Gravel", category: "Filling", kgPerBag: 25, sortOrder: 1 },
  { id: "B", name: "Cure", category: "Curing", kgPerBag: null, sortOrder: 2 },
  { id: "C", name: "Sand", category: "Filling", kgPerBag: 0, sortOrder: 3 },
];

test("hoursBetween", () => {
  assert.equal(hoursBetween("2024-01-01T08:00:00", "2024-01-01T10:30:00"), 2.5);
  assert.equal(hoursBetween("2024-01-01T08:00:00", "2024-01-01T08:20:00"), 0.3333333333333333);
  assert.equal(hoursBetween("2024-01-01T10:00:00", "2024-01-01T08:00:00"), -2);
  assert.equal(hoursBetween(null, "2024-01-01"), null);
  assert.equal(hoursBetween("x", "2024-01-01"), null);
  assert.equal(hoursBetween("2024-01-01T08:00:00", undefined), null);
  assert.equal(hoursBetween("", ""), null);
});

test("deriveEntries: empty", () => {
  assert.deepEqual(deriveEntries([]), []);
});

test("deriveEntries: end is the next entry's start; last entry open", () => {
  assert.deepEqual(DERIVED[0], {
    ...ENTRIES[0],
    toDateTime: "2024-01-01T09:30:00",
    durationHours: 1.5,
  });
  assert.deepEqual(
    DERIVED.map((e) => [e.toDateTime, e.durationHours]),
    [
      ["2024-01-01T09:30:00", 1.5],
      [null, null],
      ["2024-01-01T12:00:00", null],
      ["2024-01-01T13:00:00", 1],
      [null, null],
    ],
  );
});

test("deriveRods: running total, null length counts as 0", () => {
  assert.deepEqual(deriveRods([]), []);
  const rods = [
    { id: "r1", logCompletionId: "L", sequence: 1, length: 2.5 },
    { id: "r2", logCompletionId: "L", sequence: 2, length: null },
    { id: "r3", logCompletionId: "L", sequence: 3, length: 3.1 },
  ] as unknown as LogCompletionRod[];
  assert.deepEqual(
    deriveRods(rods).map((r) => r.totalLength),
    [2.5, 2.5, 5.6],
  );
  assert.deepEqual(deriveRods(rods)[0], { ...rods[0], totalLength: 2.5 });
});

test("per-phase aggregates for phase A", () => {
  assert.equal(hoursByPhase(DERIVED, "A"), 2.5);
  assert.equal(bagsByPhase(DERIVED, "A"), 5);
  assert.equal(weightByPhase(DERIVED, "A"), 57);
  assert.equal(firstTimeOfPhase(DERIVED, "A"), "2024-01-01T08:00:00");
  assert.equal(lastTimeOfPhase(DERIVED, "A"), "2024-01-01T13:00:00");
  // NaN depth is skipped.
  assert.equal(minTopDepthOfPhase(DERIVED, "A"), 12.5);
});

test("per-phase aggregates for phase B (open end, no depth)", () => {
  assert.equal(hoursByPhase(DERIVED, "B"), 0);
  assert.equal(bagsByPhase(DERIVED, "B"), 0);
  assert.equal(weightByPhase(DERIVED, "B"), 10);
  assert.equal(firstTimeOfPhase(DERIVED, "B"), "2024-01-01T09:30:00");
  assert.equal(lastTimeOfPhase(DERIVED, "B"), null);
  assert.equal(minTopDepthOfPhase(DERIVED, "B"), null);
});

test("per-phase aggregates for a null or unknown phase are empty", () => {
  for (const phaseId of [null, "Z"]) {
    assert.equal(hoursByPhase(DERIVED, phaseId), 0);
    assert.equal(bagsByPhase(DERIVED, phaseId), 0);
    assert.equal(weightByPhase(DERIVED, phaseId), 0);
    assert.equal(firstTimeOfPhase(DERIVED, phaseId), null);
    assert.equal(lastTimeOfPhase(DERIVED, phaseId), null);
    assert.equal(minTopDepthOfPhase(DERIVED, phaseId), null);
  }
});

test("phasesOfCategory", () => {
  assert.deepEqual(phasesOfCategory(PHASES, "Filling"), [PHASES[0], PHASES[2]]);
  assert.deepEqual(phasesOfCategory(PHASES, "Standby"), []);
});

test("hoursByCategory and totalHoursByCategory", () => {
  assert.deepEqual(hoursByCategory(DERIVED, PHASES, "Filling"), [
    { phase: PHASES[0], hours: 2.5 },
    { phase: PHASES[2], hours: 0 },
  ]);
  assert.equal(totalHoursByCategory(DERIVED, PHASES, "Filling"), 2.5);
  assert.equal(totalHoursByCategory(DERIVED, PHASES, "Geophysic"), 0);
});

test("findPhaseByName: exact, case-sensitive match", () => {
  assert.equal(findPhaseByName(PHASES, "Cure"), PHASES[1]);
  assert.equal(findPhaseByName(PHASES, "cure"), null);
  assert.equal(findPhaseByName([], "x"), null);
});

test("expectedWeightKg", () => {
  assert.equal(expectedWeightKg(3, PHASES[0]), 75);
  assert.equal(expectedWeightKg(1.5, PHASES[0]), 37.5);
  assert.equal(expectedWeightKg(0, PHASES[0]), 0);
  assert.equal(expectedWeightKg(null, PHASES[0]), null);
  assert.equal(expectedWeightKg(3, null), null);
  assert.equal(expectedWeightKg(3, PHASES[1]), null); // kgPerBag null
  assert.equal(expectedWeightKg(3, PHASES[2]), null); // kgPerBag 0
});

test("volumeLitres", () => {
  assert.equal(volumeLitres(500, 1600), 312.5);
  assert.equal(volumeLitres(0, 1600), 0);
  assert.equal(volumeLitres(-10, 1600), -6.25);
  assert.equal(volumeLitres(null, 1600), null);
  assert.equal(volumeLitres(500, null), null);
  assert.equal(volumeLitres(500, 0), null);
});

test("bulkDensity", () => {
  assert.equal(bulkDensity(312.5, 250), 1.25);
  assert.equal(bulkDensity(0, 3), 0);
  assert.equal(bulkDensity(null, 250), null);
  assert.equal(bulkDensity(10, null), null);
  assert.equal(bulkDensity(10, 0), null);
});

test("thickness", () => {
  assert.equal(thickness(10, 25.5), 15.5);
  assert.equal(thickness(30, 10), -20);
  assert.equal(thickness(null, 5), null);
  assert.equal(thickness(5, null), null);
});

test("formatHours", () => {
  assert.equal(formatHours(1.005), "1.00");
  assert.equal(formatHours(2), "2.00");
  assert.equal(formatHours(-0.5), "-0.50");
  assert.equal(formatHours(null), "-");
  assert.equal(formatHours(Number.NaN), "-");
  assert.equal(formatHours(Number.POSITIVE_INFINITY), "-");
});

test("formatNumber", () => {
  assert.equal(formatNumber(3.14159), "3.14");
  assert.equal(formatNumber(3.14159, 0), "3");
  assert.equal(formatNumber(3.14159, 4), "3.1416");
  assert.equal(formatNumber(null), "-");
  assert.equal(formatNumber(undefined), "-");
  assert.equal(formatNumber(Number.NaN), "-");
});

test("formatDateTime: local 'YYYY-MM-DD HH:mm' or '-'", () => {
  assert.equal(formatDateTime("2024-03-05T07:08:09"), "2024-03-05 07:08");
  assert.equal(formatDateTime("2024-12-31T23:59"), "2024-12-31 23:59");
  assert.equal(formatDateTime(null), "-");
  assert.equal(formatDateTime(""), "-");
  assert.equal(formatDateTime("nope"), "-");
});

test("toDateTimeLocalValue", () => {
  assert.equal(toDateTimeLocalValue("2024-03-05T07:08:09"), "2024-03-05T07:08");
  assert.equal(toDateTimeLocalValue(null), "");
  assert.equal(toDateTimeLocalValue(undefined), "");
  assert.equal(toDateTimeLocalValue("bad"), "");
});

test("fromDateTimeLocalValue: appends seconds only to 16-char values", () => {
  assert.equal(fromDateTimeLocalValue("2024-03-05T07:08"), "2024-03-05T07:08:00");
  assert.equal(fromDateTimeLocalValue("2024-03-05T07:08:09"), "2024-03-05T07:08:09");
  assert.equal(fromDateTimeLocalValue("2024-03-05"), "2024-03-05");
  assert.equal(fromDateTimeLocalValue(""), null);
});
