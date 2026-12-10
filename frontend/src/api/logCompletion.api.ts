import { getOrNull, put } from "./base";
import { ENDPOINTS } from "./endpoints";

import type { LogCompletionModel } from "../types/logCompletion.types";

/** Null when the hole has no completion log recorded yet. */
export async function fetchLogCompletion(
  drillHoleId: string,
): Promise<LogCompletionModel | null> {
  return getOrNull<LogCompletionModel>(
    ENDPOINTS.logCompletion.get(encodeURIComponent(drillHoleId)),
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
