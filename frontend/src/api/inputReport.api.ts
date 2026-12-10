import { getOrNull, put } from "#shared/api/base.ts";
import { ENDPOINTS } from "#shared/api/endpoints.ts";

import type { InputReportModel } from "../types/inputReport.types";

/** Null when the hole has no input report recorded yet. */
export async function fetchInputReport(
  drillHoleId: string,
): Promise<InputReportModel | null> {
  return getOrNull<InputReportModel>(
    ENDPOINTS.inputReport.get(encodeURIComponent(drillHoleId)),
  );
}

export async function updateInputReport(
  inputReport: InputReportModel,
): Promise<InputReportModel> {
  return put<InputReportModel, InputReportModel>(
    ENDPOINTS.inputReport.update,
    inputReport,
  );
}
