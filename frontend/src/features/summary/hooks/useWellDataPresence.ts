import { useEffect, useMemo, useState } from "react";
import { fetchAirliftReport } from "#features/airlift/api.ts";
import { fetchCaliperLog } from "#features/caliper/api.ts";
import { fetchLogCompletion } from "#features/log-completion/api.ts";
import { reviewAirlift, reviewCaliper, reviewLogCompletion, type ReviewResult } from "../utils/wellDataReview";

export type RecordCheck = ReviewResult | { state: "loading" | "error" };
export type WellDataChecks = {
  caliper: RecordCheck;
  airlift: RecordCheck;
  logCompletion: RecordCheck;
};
const LOADING: WellDataChecks = {
  caliper: { state: "loading" },
  airlift: { state: "loading" },
  logCompletion: { state: "loading" },
};

/** GET-only read checks; API errors must never be displayed as missing records. */
async function checkRecord<T>(fetchRecord: (id: string, signal: AbortSignal) => Promise<T | null>, review: (value: T | null) => ReviewResult, id: string, signal: AbortSignal): Promise<RecordCheck> {
  try { return review(await fetchRecord(id, signal)); }
  catch { return { state: "error" }; }
}

async function checkWell(id: string, signal: AbortSignal): Promise<WellDataChecks> {
  const [caliper, airlift, logCompletion] = await Promise.all([
    checkRecord(fetchCaliperLog, reviewCaliper, id, signal),
    checkRecord(fetchAirliftReport, reviewAirlift, id, signal),
    checkRecord(fetchLogCompletion, reviewLogCompletion, id, signal),
  ]);
  return { caliper, airlift, logCompletion };
}

/** Fetches only current-page wells, at most four wells concurrently. */
export function useWellDataPresence(holeIds: readonly string[]) {
  const key = useMemo(() => [...new Set(holeIds)].join("\u0000"), [holeIds]);
  const [snapshot, setSnapshot] = useState<{ key: string; values: Record<string, WellDataChecks> }>({ key: "", values: {} });

  useEffect(() => {
    const ids = key ? key.split("\u0000") : [];
    let cancelled = false;
    if (!ids.length) return;
    // Leaving the page (or its wells) cancels the checks still in flight.
    const controller = new AbortController();
    let cursor = 0;
    async function worker() {
      while (cursor < ids.length && !cancelled) {
        const id = ids[cursor++];
        const result = await checkWell(id, controller.signal);
        if (!cancelled) {
          setSnapshot((previous) => ({
            key,
            values: { ...(previous.key === key ? previous.values : {}), [id]: result },
          }));
        }
      }
    }
    void Promise.all(Array.from({ length: Math.min(4, ids.length) }, () => worker()));
    return () => { cancelled = true; controller.abort(); };
  }, [key]);

  return (id: string): WellDataChecks =>
    snapshot.key === key ? snapshot.values[id] ?? LOADING : LOADING;
}
