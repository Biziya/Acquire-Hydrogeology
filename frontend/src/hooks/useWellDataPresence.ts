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
async function checkRecord<T>(fetchRecord: (id: string) => Promise<T | null>, review: (value: T | null) => ReviewResult, id: string): Promise<RecordCheck> {
  try { return review(await fetchRecord(id)); }
  catch { return { state: "error" }; }
}

async function checkWell(id: string): Promise<WellDataChecks> {
  const [caliper, airlift, logCompletion] = await Promise.all([
    checkRecord(fetchCaliperLog, reviewCaliper, id),
    checkRecord(fetchAirliftReport, reviewAirlift, id),
    checkRecord(fetchLogCompletion, reviewLogCompletion, id),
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
    let cursor = 0;
    async function worker() {
      while (cursor < ids.length && !cancelled) {
        const id = ids[cursor++];
        const result = await checkWell(id);
        if (!cancelled) {
          setSnapshot((previous) => ({
            key,
            values: { ...(previous.key === key ? previous.values : {}), [id]: result },
          }));
        }
      }
    }
    void Promise.all(Array.from({ length: Math.min(4, ids.length) }, () => worker()));
    return () => { cancelled = true; };
  }, [key]);

  return (id: string): WellDataChecks =>
    snapshot.key === key ? snapshot.values[id] ?? LOADING : LOADING;
}
