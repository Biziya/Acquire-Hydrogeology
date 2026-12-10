import type { AirliftStep } from "../types/airlift.types";

/**
 * Development duration is the time until the next row starts. Rows use local
 * HH:mm clock times; if the next time is earlier, the interval crosses midnight.
 * Missing/invalid times do not have a calculable duration.
 */
function clockMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = match[3] === undefined ? 0 : Number(match[3]);
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  return hours * 60 + minutes + seconds / 60;
}

export function calculateStepDurationMinutes(
  steps: AirliftStep[],
  index: number,
): number | null {
  if (index < 0 || index >= steps.length - 1) return null;
  const start = clockMinutes(steps[index].fromTime);
  const end = clockMinutes(steps[index + 1].fromTime);
  if (start === null || end === null) return null;
  const difference = end - start;
  return difference < 0 ? difference + 24 * 60 : difference;
}

/** Discard manually entered/stale durations, including in the API save payload. */
export function withCalculatedStepDurations(steps: AirliftStep[]): AirliftStep[] {
  return steps.map((step, index) => ({
    ...step,
    timeMinutes: calculateStepDurationMinutes(steps, index),
  }));
}

