import { get, put } from "./base";
import { ENDPOINTS } from "./endpoints";

import type { LithologyLayer } from "../types/lithology.types";

export async function fetchLithologyLayers(
  drillHoleId: string,
): Promise<LithologyLayer[]> {
  return get<LithologyLayer[]>(
    ENDPOINTS.lithology.get(encodeURIComponent(drillHoleId)),
  );
}

/**
 * Replaces the whole log for the hole. Layers left out of `layers` are
 * deleted, which matches how the editor works: it edits the log as a unit.
 */
export async function updateLithologyLayers(
  drillHoleId: string,
  layers: LithologyLayer[],
): Promise<LithologyLayer[]> {
  return put<LithologyLayer[], LithologyLayer[]>(
    ENDPOINTS.lithology.update(encodeURIComponent(drillHoleId)),
    layers,
  );
}
