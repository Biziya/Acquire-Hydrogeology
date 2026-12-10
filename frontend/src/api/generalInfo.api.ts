import { getOrNull, post } from "./base";
import { ENDPOINTS } from "./endpoints";

import type { GeneralInfo } from "../types/generalInfo.types";

/** Null when the hole has no general info sheet recorded yet. */
export async function fetchGeneralInfo(
  drillHoleId: string,
): Promise<GeneralInfo | null> {
  return getOrNull<GeneralInfo>(
    ENDPOINTS.generalInfo.get(encodeURIComponent(drillHoleId)),
  );
}

/**
 * Creates or replaces the sheet. POST, not PUT: the endpoint is an upsert
 * keyed on drillHoleId rather than a write to a known resource URL.
 * Returns the saved sheet as the database has it.
 */
export async function saveGeneralInfo(
  generalInfo: GeneralInfo,
): Promise<GeneralInfo> {
  return post<GeneralInfo, GeneralInfo>(ENDPOINTS.generalInfo.save, generalInfo);
}
