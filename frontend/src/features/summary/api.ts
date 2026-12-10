import { get } from "#shared/api/base.ts";
import type { SummarySources } from "./utils/summaryRowTypes";

/** One of the backend's per-hole bundles, without Project/Hole collar data. */
export type SummarySourceBundle = Pick<
  SummarySources,
  "generalInfo" | "tubing" | "completion" | "inputReport" | "logCompletion" | "caliper"
> & { holeId: string };

/**
 * GET, not POST: these are read-only source sheets. Repeated query keys
 * avoid commas in business IDs and keep each request small enough for IIS.
 * A failed request must reject: never silently turn DB failures into blanks.
 */
export function fetchSummaryRows(
  holeIds: readonly string[],
  signal?: AbortSignal,
): Promise<SummarySourceBundle[]> {
  if (holeIds.length === 0 || holeIds.length > 20) {
    throw new Error("Summary batch must have between 1 and 20 holes.");
  }
  const params = new URLSearchParams();
  for (const id of holeIds) params.append("holeIds", id);
  return get<SummarySourceBundle[]>(`/Summary/GetRows?${params.toString()}`, { signal });
}
