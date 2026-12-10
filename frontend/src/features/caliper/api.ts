import { del, getOrNull, put } from "#shared/api/base.ts";
import { ENDPOINTS } from "#shared/api/endpoints.ts";

import type { CaliperLogModel } from "./types";

/** Null when the hole has no caliper log imported yet. */
export async function fetchCaliperLog(
  drillHoleId: string,
  signal?: AbortSignal,
): Promise<CaliperLogModel | null> {
  return getOrNull<CaliperLogModel>(
    ENDPOINTS.caliper.get(encodeURIComponent(drillHoleId)),
    signal,
  );
}

/**
 * Saves the log. The readings in the payload replace the stored set
 * wholesale, which is what a re-import of the same hole does.
 */
export async function updateCaliperLog(
  caliperLog: CaliperLogModel,
): Promise<CaliperLogModel> {
  return put<CaliperLogModel, CaliperLogModel>(
    ENDPOINTS.caliper.update,
    caliperLog,
  );
}

/** Clears the stored log, so a different LAS can replace it outright. */
export async function deleteCaliperLog(drillHoleId: string): Promise<void> {
  return del(ENDPOINTS.caliper.remove(encodeURIComponent(drillHoleId)));
}
