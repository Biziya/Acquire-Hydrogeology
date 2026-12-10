import { get } from "./base";
import { ENDPOINTS } from "./endpoints";

import type { ReferenceData } from "#shared/types/common.types.ts";

/**
 * Fetches every lookup list in one round trip.
 *
 * This used to be twelve separate calls to per-entity controllers that were
 * never implemented on the backend. The API exposes a single aggregate.
 */
export async function fetchReferenceData(): Promise<ReferenceData> {
  return get<ReferenceData>(ENDPOINTS.referenceData);
}
