// Characterization tests: they pin today's behaviour ahead of a refactor.
// Expected values were captured by running the current code, not derived
// from what the code "should" do.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import type { AirliftStep } from "../types/airlift.types.ts";

// airliftCalculations.ts imports its siblings without a file extension (the
// bundler resolves them). Node's test runner does not, so fall back to ".ts"
// for relative specifiers that fail to resolve.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith(".")) return next(`${specifier}.ts`, context);
      throw error;
    }
  },
});

const {
  calculateStepVolumeL,
  calculateTotals,
  resolveEndTime,
  createEmptyStep,
  createDefaultSteps,
  createEmptyHeader,
  createEmptyReception,
  createEmptyReport,
  normaliseReport,
  formatAirliftNumber,
} = await import("./airliftCalculations.ts");

const step = (
  fromTime: string,
  flowRateM3h: number | null,
  timeMinutes: number | null = null,
  sequence = 1,
): AirliftStep => ({
  id: `s${sequence}`,
  airliftReportId: "r",
  sequence,
  kind: "start",
  label: "L",
  fromTime,
  pressureBar: null,
  timeMinutes,
  flowRateM3h,
  airFlowRateM3h: null,
  waterQuality: "",
  sampleNumber: "",
  observation: "",
});

function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const EMPTY_HEADER_WITHOUT_DATE = {
  airliftTypeId: "DOUBLE",
  wellId: "",
  stickUpM: null,
  staticLevelBeforeM: null,
  staticLevelAfterM: null,
  screenTopM: null,
  screenBottomM: null,
  theoreticalDepthM: null,
  holeDepthBeforeM: null,
  holeDepthAfterM: null,
  casing: { role: "casing", type: "PVC", insideDiameterMm: null },
  screen: { role: "screen", type: "PVC", insideDiameterMm: null },
  airColumn: { kind: "air", isUsed: true, type: "PVC", diameterMm: null, depthM: null },
  waterColumn: { kind: "water", isUsed: false, type: "", diameterMm: null, depthM: null },
  compressorType: "",
};

const EMPTY_RECEPTION = {
  finalDepthM: null,
  receptionFlowRateM3h: null,
  waterQuality: "",
  sprAfterDevelopment: "",
  supervisor: "",
  supervisorId: null,
  compressorOperator: "",
  hydrogeologist: "",
  hydrogeologistId: null,
};

test("calculateStepVolumeL: minutes x m3/h -> litres", () => {
  assert.equal(calculateStepVolumeL(step("", 12, 30)), 6000);
  assert.equal(calculateStepVolumeL(step("", 7.3, 17)), 2068.3333333333335);
});

test("calculateStepVolumeL: null when time or flow is missing", () => {
  assert.equal(calculateStepVolumeL(step("", null, 30)), null);
  assert.equal(calculateStepVolumeL(step("", 12, null)), null);
});

test("calculateStepVolumeL: zero time with negative flow gives -0", () => {
  assert.ok(Object.is(calculateStepVolumeL(step("", -2, 0)), -0));
});

test("calculateTotals: empty list", () => {
  assert.deepEqual(calculateTotals([]), {
    totalVolumeL: 0,
    totalTimeMinutes: 0,
    totalTimeHours: 0,
  });
});

test("calculateTotals: durations come from fromTime, stored timeMinutes ignored", () => {
  // 09:00->10:30 = 90 min @12, 10:30->10:45 = 15 min @6, null flow, bad time.
  const totals = calculateTotals([
    step("09:00", 12, 999),
    step("10:30", 6),
    step("10:45", null),
    step("bad", 5),
  ]);
  assert.deepEqual(totals, {
    totalVolumeL: 19500,
    totalTimeMinutes: 105,
    totalTimeHours: 1.75,
  });
});

test("calculateTotals: crosses midnight", () => {
  assert.deepEqual(calculateTotals([step("23:50", 10), step("00:20", 3.7)]), {
    totalVolumeL: 5000,
    totalTimeMinutes: 30,
    totalTimeHours: 0.5,
  });
});

test("resolveEndTime: next row's fromTime or empty string", () => {
  const steps = [step("09:00", 1), step("10:00", 1)];
  assert.equal(resolveEndTime(steps, 0), "10:00");
  assert.equal(resolveEndTime(steps, 1), "");
  assert.equal(resolveEndTime([], -1), "");
});

test("createEmptyStep: blank row with a generated id", () => {
  const { id, ...rest } = createEmptyStep("r", 3, "stop", "Stop");
  assert.equal(typeof id, "string");
  assert.ok(id.length > 0);
  assert.deepEqual(rest, {
    airliftReportId: "r",
    sequence: 3,
    kind: "stop",
    label: "Stop",
    fromTime: "",
    pressureBar: null,
    timeMinutes: null,
    flowRateM3h: null,
    airFlowRateM3h: null,
    waterQuality: "",
    sampleNumber: "",
    observation: "",
  });
});

test("createDefaultSteps: 12 start/stop pairs then Start 13 and Start 14", () => {
  const steps = createDefaultSteps("rep");
  assert.equal(steps.length, 26);
  const expected: string[] = [];
  for (let i = 1; i <= 12; i += 1) {
    expected.push(`Start ${i}/start/${i * 2 - 1}`, `Stop/stop/${i * 2}`);
  }
  expected.push("Start 13/start/25", "Start 14/start/26");
  assert.deepEqual(
    steps.map((s) => `${s.label}/${s.kind}/${s.sequence}`),
    expected,
  );
  assert.ok(steps.every((s) => s.airliftReportId === "rep"));
  assert.equal(new Set(steps.map((s) => s.id)).size, 26);
});

test("createEmptyHeader: defaults, dated today in local time", () => {
  const { date, ...rest } = createEmptyHeader();
  assert.equal(date, localToday());
  assert.deepEqual(rest, EMPTY_HEADER_WITHOUT_DATE);
});

test("createEmptyReception: defaults", () => {
  assert.deepEqual(createEmptyReception(), EMPTY_RECEPTION);
});

test("createEmptyReport: merges defaults and builds 26 steps for its own id", () => {
  const report = createEmptyReport("hole", { wellId: "W1" }, { supervisor: "X" });
  assert.equal(report.drillHoleId, "hole");
  assert.equal(typeof report.id, "string");
  assert.equal(report.header.wellId, "W1");
  assert.equal(report.header.airliftTypeId, "DOUBLE");
  assert.equal(report.reception.supervisor, "X");
  assert.equal(report.reception.hydrogeologist, "");
  assert.equal(report.steps.length, 26);
  assert.ok(report.steps.every((s) => s.airliftReportId === report.id));
});

test("createEmptyReport: no defaults given", () => {
  const report = createEmptyReport("h");
  assert.deepEqual(report.reception, EMPTY_RECEPTION);
  assert.equal(report.header.wellId, "");
});

test("normaliseReport: sorts steps, recomputes durations, fills blocks", () => {
  const input = {
    id: "R",
    drillHoleId: "H",
    header: { wellId: "W", airliftTypeId: "SINGLE" },
    steps: [step("10:00", 1, 5, 2), step("09:00", 2, 5, 1)],
    reception: { supervisor: "S" },
  } as never;
  const result = normaliseReport(input);
  const { date, ...header } = result.header;
  assert.equal(date, localToday());
  assert.deepEqual(header, {
    ...EMPTY_HEADER_WITHOUT_DATE,
    airliftTypeId: "SINGLE",
    wellId: "W",
  });
  assert.deepEqual(result.steps, [
    { ...step("09:00", 2, 60, 1) },
    { ...step("10:00", 1, null, 2) },
  ]);
  assert.deepEqual(result.reception, { ...EMPTY_RECEPTION, supervisor: "S" });
  assert.equal(result.id, "R");
  assert.equal(result.drillHoleId, "H");
});

test("normaliseReport: missing header/steps/reception", () => {
  const result = normaliseReport({ id: "R", drillHoleId: "H" } as never);
  assert.equal(result.header.airliftTypeId, "DOUBLE");
  assert.equal(result.steps.length, 26);
  assert.ok(result.steps.every((s) => s.airliftReportId === "R"));
  assert.ok(result.steps.every((s) => s.timeMinutes === null));
  assert.deepEqual(result.reception, EMPTY_RECEPTION);
});

test("normaliseReport: unknown airlift type and empty steps", () => {
  const result = normaliseReport({
    id: "R",
    drillHoleId: "H",
    header: { airliftTypeId: "weird" },
    steps: [],
  } as never);
  assert.equal(result.header.airliftTypeId, "DOUBLE");
  assert.equal(result.steps.length, 26);
});

test("formatAirliftNumber: en-US grouping and fixed digits", () => {
  assert.equal(formatAirliftNumber(1234.567), "1,234.57");
  assert.equal(formatAirliftNumber(1234.567, 0), "1,235");
  assert.equal(formatAirliftNumber(1e6, 1), "1,000,000.0");
  assert.equal(formatAirliftNumber(0.125, 2), "0.13");
  assert.equal(formatAirliftNumber(-0.005), "-0.01");
});

test("formatAirliftNumber: empty string for null/undefined/non-finite", () => {
  assert.equal(formatAirliftNumber(null), "");
  assert.equal(formatAirliftNumber(undefined), "");
  assert.equal(formatAirliftNumber(Number.NaN), "");
  assert.equal(formatAirliftNumber(Number.POSITIVE_INFINITY), "");
});
