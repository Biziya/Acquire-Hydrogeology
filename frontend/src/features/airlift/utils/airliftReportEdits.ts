import { createEmptyStep } from "./airliftCalculations.ts";

import type {
  AirliftColumn,
  AirliftColumnKind,
  AirliftHeader,
  AirliftPipe,
  AirliftPipeRole,
  AirliftReception,
  AirliftReportModel,
  AirliftStep,
} from "../types.ts";

/*
 * Pure state transforms behind useAirlift's updaters. Each takes the current
 * editable copy of the sheet (or null) and returns the next one.
 */

export function withHeaderField<K extends keyof AirliftHeader>(
  current: AirliftReportModel | null,
  field: K,
  value: AirliftHeader[K],
): AirliftReportModel | null {
  return current
    ? {
        ...current,
        header: {
          ...current.header,
          [field]: value,
        },
      }
    : current;
}

export function withPipe(
  current: AirliftReportModel | null,
  role: AirliftPipeRole,
  patch: Partial<AirliftPipe>,
): AirliftReportModel | null {
  return current
    ? {
        ...current,
        header: {
          ...current.header,
          [role]: {
            ...current.header[role],
            ...patch,
          },
        },
      }
    : current;
}

export function withColumn(
  current: AirliftReportModel | null,
  kind: AirliftColumnKind,
  patch: Partial<AirliftColumn>,
): AirliftReportModel | null {
  const field = kind === "air" ? "airColumn" : "waterColumn";

  return current
    ? {
        ...current,
        header: {
          ...current.header,
          [field]: (() => {
            const updated = { ...current.header[field], ...patch };
            return {
              ...updated,
              isUsed:
                updated.diameterMm !== null ||
                updated.depthM !== null ||
                (kind === "water" && updated.type.trim().length > 0),
            };
          })(),
        },
      }
    : current;
}

export function withStepPatch(
  current: AirliftReportModel | null,
  stepId: string,
  patch: Partial<AirliftStep>,
): AirliftReportModel | null {
  return current
    ? {
        ...current,
        steps: current.steps.map((step) =>
          step.id === stepId
            ? {
                ...step,
                ...patch,
              }
            : step,
        ),
      }
    : current;
}

export function withAddedStep(
  current: AirliftReportModel | null,
  kind: AirliftStep["kind"],
): AirliftReportModel | null {
  if (!current) {
    return current;
  }

  const startCount = current.steps.filter(
    (step) => step.kind === "start",
  ).length;

  return {
    ...current,
    steps: [
      ...current.steps,
      createEmptyStep(
        current.id,
        current.steps.length + 1,
        kind,
        kind === "start" ? `Start ${startCount + 1}` : "Stop",
      ),
    ],
  };
}

export function withoutStep(
  current: AirliftReportModel | null,
  stepId: string,
): AirliftReportModel | null {
  return current
    ? {
        ...current,
        steps: current.steps
          .filter((step) => step.id !== stepId)
          .map((step, index) => ({
            ...step,
            sequence: index + 1,
          })),
      }
    : current;
}

export function withReceptionField<K extends keyof AirliftReception>(
  current: AirliftReportModel | null,
  field: K,
  value: AirliftReception[K],
): AirliftReportModel | null {
  return current
    ? {
        ...current,
        reception: {
          ...current.reception,
          [field]: value,
        },
      }
    : current;
}
