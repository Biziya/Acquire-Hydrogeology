import { del, get, getOrNull, put } from "#shared/api/base.ts";
import { ENDPOINTS } from "#shared/api/endpoints.ts";

import type { AirliftReportModel, AirliftReportSummary } from "./types";

/** List all saved sessions for a drillhole, including ones on the same date. */
export async function listAirliftReports(drillHoleId: string): Promise<AirliftReportSummary[]> {
  return get<AirliftReportSummary[]>(ENDPOINTS.airlift.list(drillHoleId));
}

/** Select one particular session by its own Id. */
export async function fetchAirliftReportById(reportId: string): Promise<AirliftReportModel | null> {
  return getOrNull<AirliftReportModel>(ENDPOINTS.airlift.byId(reportId));
}

/**
 * Null when the hole has no development sheet recorded yet, so the page can
 * offer to start a new one instead of showing an error.
 */
export async function fetchAirliftReport(
  drillHoleId: string,
  signal?: AbortSignal,
): Promise<AirliftReportModel | null> {
  return getOrNull<AirliftReportModel>(
    ENDPOINTS.airlift.get(encodeURIComponent(drillHoleId)),
    signal,
  );
}

export async function updateAirliftReport(
  airliftReport: AirliftReportModel,
): Promise<AirliftReportModel> {
  return put<AirliftReportModel, AirliftReportModel>(
    ENDPOINTS.airlift.update,
    airliftReport,
  );
}

/** Permanently delete one saved Airlift session (and its steps), not Input Report. */
export async function deleteAirliftSession(drillHoleId: string, reportId: string): Promise<void> {
  return del(ENDPOINTS.airlift.deleteSession(drillHoleId, reportId));
}
