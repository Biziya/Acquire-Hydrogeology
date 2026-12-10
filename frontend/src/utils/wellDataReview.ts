import type { AirliftReportModel } from "#features/airlift/types.ts";
import type { CaliperLogModel } from "#features/caliper/types.ts";
import type { LogCompletionModel } from "#features/log-completion/types.ts";
import { validateLogEntries } from "#features/log-completion/utils/logCompletionValidation.ts";

/** Informational checks only. These are NOT completion criteria or sign-off. */
export type ReviewResult = {
  state: "not-recorded" | "needs-review" | "no-obvious-issues";
  reason?: string;
};

export function reviewCaliper(log: CaliperLogModel | null): ReviewResult {
  if (!log) return { state: "not-recorded" };
  const readings = log.readings?.filter((reading) => !reading.isSeed) ?? [];
  if (!readings.length) return { state: "needs-review", reason: "No measured depth rows." };
  if (readings.some((reading) => !Number.isFinite(reading.depth) || reading.depth < 0 ||
    reading.caliper === null || !Number.isFinite(reading.caliper) || reading.caliper <= 0)) {
    return { state: "needs-review", reason: "A measured row has a missing or invalid depth/caliper value." };
  }
  return { state: "no-obvious-issues" };
}

export function reviewAirlift(report: AirliftReportModel | null): ReviewResult {
  if (!report) return { state: "not-recorded" };
  if (!report.steps?.length) return { state: "needs-review", reason: "No development steps recorded." };
  if (report.steps.some((step) => !/^\d{2}:\d{2}$/.test(step.fromTime ?? "") ||
    Number(step.fromTime.slice(0, 2)) > 23 || Number(step.fromTime.slice(3, 5)) > 59)) {
    return { state: "needs-review", reason: "A development step has a missing or invalid start time." };
  }
  return { state: "no-obvious-issues" };
}

export function reviewLogCompletion(log: LogCompletionModel | null): ReviewResult {
  if (!log) return { state: "not-recorded" };
  if (!log.entries?.length) return { state: "needs-review", reason: "No phase entries recorded." };
  const validation = validateLogEntries(log.entries);
  const errors = validation.issues.filter((issue) => issue.severity === "error");
  if (errors.length) return { state: "needs-review", reason: `${errors.length} phase-log validation error(s).` };
  if (validation.issues.length) return { state: "needs-review", reason: `${validation.issues.length} phase-log warning(s).` };
  return { state: "no-obvious-issues" };
}
