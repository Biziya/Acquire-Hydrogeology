import type { AirliftReportSummary } from "../types/airlift.types";

/** Sessions are identified by Id, never by date; two sessions can share a date. */
export function sortAirliftSessions(
  sessions: readonly AirliftReportSummary[],
): AirliftReportSummary[] {
  return [...sessions].sort((a, b) =>
    b.headerDate.localeCompare(a.headerDate) ||
    b.createdDate.localeCompare(a.createdDate) ||
    b.id.localeCompare(a.id),
  );
}
