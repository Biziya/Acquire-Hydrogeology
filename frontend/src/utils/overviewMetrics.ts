import { holeProgress } from "./holeProgress.ts";

/**
 * Campaign overview counts based only on the acQuire collar metadata.
 * No instruction/report sheets are fetched for these counts.
 * The source dates are free text, so "finished" means both fields
 * are populated, not that either value parsed as a real date.
 */
export function overviewProgressCounts<T extends {
  hole: { startDate?: string | null; endDate?: string | null };
}>(holes: readonly T[]) {
  const counts = {
    total: holes.length,
    notStarted: 0,
    inProgress: 0,
    finished: 0,
    unclear: 0,
  };
  for (const item of holes) {
    switch (holeProgress(item.hole)) {
      case "not-started": counts.notStarted += 1; break;
      case "in-progress": counts.inProgress += 1; break;
      case "finished": counts.finished += 1; break;
      case "unknown": counts.unclear += 1; break;
    }
  }
  return counts;
}
