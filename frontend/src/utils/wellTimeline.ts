/**
 * The timeline does not invent a planning date from the acQuire collar's
 * free-text StartDate, or interpret a missing milestone as completed.
 * Only Input Report drilling completion and Airlift header date are
 * currently documented sources for timeline dates.
 */
export type MilestoneKey =
  | "planning"
  | "drillingCompleted"
  | "airlift"
  | "pumpingTest"
  | "stepDrawdown"
  | "validation";

export type WellMilestone = {
  key: MilestoneKey;
  date: string | null;
};

/** Accept only real calendar dates, optionally followed by a clock time. */
export function recordedCalendarDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/);
  if (!date) return null;
  const year = Number(date[1]);
  const month = Number(date[2]);
  const day = Number(date[3]);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return candidate.getUTCFullYear() === year && candidate.getUTCMonth() + 1 === month && candidate.getUTCDate() === day
    ? `${date[1]}-${date[2]}-${date[3]}`
    : null;
}

export function buildWellTimeline(input: {
  drillingEndDateTime?: string | null;
  airliftDate?: string | null;
}): WellMilestone[] {
  return [
    { key: "planning", date: null },
    { key: "drillingCompleted", date: recordedCalendarDate(input.drillingEndDateTime) },
    { key: "airlift", date: recordedCalendarDate(input.airliftDate) },
    { key: "pumpingTest", date: null },
    { key: "stepDrawdown", date: null },
    { key: "validation", date: null },
  ];
}
