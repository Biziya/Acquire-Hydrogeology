import { getOrNull, put } from "#shared/api/base.ts";
import { ENDPOINTS } from "#shared/api/endpoints.ts";

import type { LogCompletionModel } from "./types";

/** Null when the hole has no completion log recorded yet. */
export async function fetchLogCompletion(
  drillHoleId: string,
  signal?: AbortSignal,
): Promise<LogCompletionModel | null> {
  return getOrNull<LogCompletionModel>(
    ENDPOINTS.logCompletion.get(encodeURIComponent(drillHoleId)),
    signal,
  );
}

export async function updateLogCompletion(
  logCompletion: LogCompletionModel,
): Promise<LogCompletionModel> {
  return put<LogCompletionModel, LogCompletionModel>(
    ENDPOINTS.logCompletion.update,
    logCompletion,
  );
}
