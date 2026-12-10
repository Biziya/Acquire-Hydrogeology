import { createId } from "#shared/utils/createId.ts";
import { withCalculatedStepDurations } from "./airliftDuration";

import type {
  AirliftHeader,
  AirliftReception,
  AirliftReportModel,
  AirliftStep,
  AirliftTotals,
} from "../types/airlift.types";
import { todayLocalDate } from "#shared/utils/format.ts";

/**
 * Sheet column G: =H * I / 60 * 1000
 * time (min) x flowrate (m3/h) -> litres
 */
export function calculateStepVolumeL(step: AirliftStep): number | null {
  if (step.timeMinutes === null || step.flowRateM3h === null) {
    return null;
  }

  return (step.timeMinutes * step.flowRateM3h * 1000) / 60;
}

export function calculateTotals(steps: AirliftStep[]): AirliftTotals {
  const calculatedSteps = withCalculatedStepDurations(steps);
  const totalVolumeL = calculatedSteps.reduce(
    (total, step) => total + (calculateStepVolumeL(step) ?? 0),
    0,
  );

  const totalTimeMinutes = calculatedSteps.reduce(
    (total, step) => total + (step.timeMinutes ?? 0),
    0,
  );

  return {
    totalVolumeL,
    totalTimeMinutes,
    totalTimeHours: totalTimeMinutes / 60,
  };
}

/** The "to" hour of a row is the "from" hour of the following row. */
export function resolveEndTime(steps: AirliftStep[], index: number): string {
  return steps[index + 1]?.fromTime ?? "";
}

export function createEmptyStep(
  airliftReportId: string,
  sequence: number,
  kind: AirliftStep["kind"],
  label: string,
): AirliftStep {
  return {
    id: createId(),
    airliftReportId,
    sequence,
    kind,
    label,
    fromTime: "",
    pressureBar: null,
    timeMinutes: null,
    flowRateM3h: null,
    airFlowRateM3h: null,
    waterQuality: "",
    sampleNumber: "",
    observation: "",
  };
}

/**
 * The paper sheet has twelve Start/Stop pairs followed by two spare starts.
 */
export function createDefaultSteps(airliftReportId: string): AirliftStep[] {
  const steps: AirliftStep[] = [];

  for (let index = 1; index <= 12; index += 1) {
    steps.push(
      createEmptyStep(
        airliftReportId,
        steps.length + 1,
        "start",
        `Start ${index}`,
      ),
    );

    steps.push(
      createEmptyStep(airliftReportId, steps.length + 1, "stop", "Stop"),
    );
  }

  steps.push(
    createEmptyStep(airliftReportId, steps.length + 1, "start", "Start 13"),
  );

  steps.push(
    createEmptyStep(airliftReportId, steps.length + 1, "start", "Start 14"),
  );

  return steps;
}

export function createEmptyHeader(): AirliftHeader {
  return {
    airliftTypeId: "DOUBLE",
    /*
     * toISOString() converts to UTC first, so a sheet started at 07:00
     * in Ulaanbaatar (UTC+8) was dated to the previous day
     * (TC-AIR-202). The date is taken in the user's own timezone.
     */
    date: todayLocalDate(),
    wellId: "",

    stickUpM: null,

    staticLevelBeforeM: null,
    staticLevelAfterM: null,

    screenTopM: null,
    screenBottomM: null,

    theoreticalDepthM: null,

    holeDepthBeforeM: null,
    holeDepthAfterM: null,

    casing: {
      role: "casing",
      type: "PVC",
      insideDiameterMm: null,
    },

    screen: {
      role: "screen",
      type: "PVC",
      insideDiameterMm: null,
    },

    airColumn: {
      kind: "air",
      isUsed: true,
      type: "PVC",
      diameterMm: null,
      depthM: null,
    },

    waterColumn: {
      kind: "water",
      isUsed: false,
      type: "",
      diameterMm: null,
      depthM: null,
    },

    compressorType: "",
  };
}

export function createEmptyReception(): AirliftReception {
  return {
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
}

/**
 * Used when a hole has no sheet on the server yet.
 */
export function createEmptyReport(
  drillHoleId: string,
  headerDefaults: Partial<AirliftHeader> = {},
  receptionDefaults: Partial<AirliftReception> = {},
): AirliftReportModel {
  const id = createId();

  return {
    id,
    drillHoleId,

    header: {
      ...createEmptyHeader(),
      ...headerDefaults,
    },

    steps: createDefaultSteps(id),

    reception: {
      ...createEmptyReception(),
      ...receptionDefaults,
    },
  };
}

/**
 * The server may leave collections or nested blocks out, so make sure the page
 * always works with a complete report.
 */
export function normaliseReport(
  report: AirliftReportModel,
): AirliftReportModel {
  const steps = (report.steps ?? [])
    .slice()
    .sort((first, second) => first.sequence - second.sequence);

  return {
    ...report,

    header: {
      ...createEmptyHeader(),
      ...report.header,
      airliftTypeId:
        report.header?.airliftTypeId === "SINGLE" ? "SINGLE" : "DOUBLE",
    },

    steps: withCalculatedStepDurations(
      steps.length > 0 ? steps : createDefaultSteps(report.id),
    ),

    reception: {
      ...createEmptyReception(),
      ...report.reception,
    },
  };
}

export function formatAirliftNumber(
  value: number | null | undefined,
  fractionDigits = 2,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "";
  }

  return value.toLocaleString("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}
