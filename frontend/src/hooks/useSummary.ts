import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { fetchSummaryRows } from "../api/summary.api";
import { mapWithConcurrency } from "#shared/utils/mapWithConcurrency.ts";
import { buildSummaryRow } from "../utils/summaryRow";

import type { SummaryReference, SummaryRow, SummarySources } from "../utils/summaryRow";
import type { Drillhole, Project } from "#shared/types/common.types.ts";

/**
 * The backend batches existing repository reads, rather than launching six
 * HTTP requests per hole. It still makes six SQL reads per hole and is not a
 * set-based reporting query. Keep the concurrency bounded. A future optimized
 * backend endpoint can preserve this wire contract.
 */
const BATCH_SIZE = 20;
const BATCH_CONCURRENCY = 2;

export type SummaryTarget = { project: Project; hole: Drillhole };
export type SummaryProgress = { completed: number; total: number };

function batches<T>(items: readonly T[], batchSize: number): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += batchSize) {
    result.push(items.slice(index, index + batchSize));
  }
  return result;
}

/** Loads and caches bundles. The caller chooses page-only vs all filtered holes. */
export function useSummary(targets: SummaryTarget[], reference: SummaryReference) {
  const [loaded, setLoaded] = useState<Map<string, SummarySources>>(() => new Map());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<SummaryProgress>({ completed: 0, total: 0 });
  const [reloadToken, setReloadToken] = useState(0);

  const loadedRef = useRef(loaded);
  loadedRef.current = loaded;
  const targetsRef = useRef(targets);
  targetsRef.current = targets;

  const targetKey = useMemo(
    () => targets.map(({ hole }) => hole.holeId).sort().join("\u0000"),
    [targets],
  );

  useEffect(() => {
    const missing = targetsRef.current.filter(
      ({ hole }) => !loadedRef.current.has(hole.holeId),
    );

    if (!missing.length) {
      setIsLoading(false);
      setProgress({ completed: 0, total: 0 });
      setError(null);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setError(null);
      setProgress({ completed: 0, total: missing.length });
      let completed = 0;

      try {
        const fetched = await mapWithConcurrency(
          batches(missing, BATCH_SIZE),
          BATCH_CONCURRENCY,
          async (batch) => {
            const received = await fetchSummaryRows(
              batch.map(({ hole }) => hole.holeId),
              controller.signal,
            );
            const byId = new Map(received.map((bundle) => [bundle.holeId, bundle]));
            const sources = batch.map(({ hole, project }) => {
              const bundle = byId.get(hole.holeId);
              if (!bundle) throw new Error(`Summary omitted well ${hole.holeId}.`);
              return { project, hole, ...bundle } as SummarySources;
            });
            completed += batch.length;
            if (!cancelled) setProgress({ completed, total: missing.length });
            return sources;
          },
        );

        if (cancelled) return;
        setLoaded((previous) => {
          const next = new Map(previous);
          for (const batch of fetched) {
            for (const source of batch) next.set(source.hole.holeId, source);
          }
          return next;
        });
      } catch (caughtError) {
        if (!cancelled) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Could not load the summary for these wells.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
      // Cancel expensive campaign searches when filters/scope change.
      // The backend receives HttpContext.RequestAborted as its token.
      controller.abort();
    };
  }, [targetKey, reloadToken]);

  // Use position in the *requested* list, not the local page index.
  const rows = useMemo<SummaryRow[]>(() =>
    targets.flatMap((target, index) => {
      const sources = loaded.get(target.hole.holeId);
      return sources ? [buildSummaryRow(sources, reference, index + 1)] : [];
    }),
    [targets, loaded, reference],
  );

  const reload = useCallback(() => {
    setLoaded(new Map());
    loadedRef.current = new Map();
    setReloadToken((token) => token + 1);
  }, []);

  return { rows, isLoading, error, progress, reload };
}
