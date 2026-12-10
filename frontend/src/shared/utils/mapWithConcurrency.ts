// src/utils/mapWithConcurrency.ts
//
// Runs an async job over a list, a few at a time.
//
// The Summary page needs six sheets for every hole in a campaign. A
// forty-hole project is 240 requests, and firing them all at once
// starves the browser's connection pool, so the first rows take as long
// as the last. A small window keeps the rows arriving steadily and the
// server's load predictable.
//
// Kept free of imports so it can be unit tested directly.

export type ProgressReport = {
  completed: number;
  total: number;
};

/**
 * Maps `items` through `job`, never running more than `limit` at once.
 *
 * Results come back in the order of `items`, not the order they
 * finished, so the caller does not have to re-sort.
 *
 * `job` is expected to handle its own failures - the Summary turns a
 * missing sheet into null rather than an error. A rejection here still
 * rejects the whole run, which is the right behaviour for a genuine
 * fault such as the API being unreachable.
 */
export async function mapWithConcurrency<TItem, TResult>(
  items: readonly TItem[],
  limit: number,
  job: (item: TItem, index: number) => Promise<TResult>,
  onProgress?: (progress: ProgressReport) => void,
): Promise<TResult[]> {
  const total = items.length;

  if (total === 0) return [];

  // A limit below one would deadlock; above the list length it is just
  // the list length.
  const windowSize = Math.max(1, Math.min(Math.floor(limit), total));

  const results = new Array<TResult>(total);

  let nextIndex = 0;
  let completed = 0;

  async function runWorker(): Promise<void> {
    for (;;) {
      const index = nextIndex;
      nextIndex += 1;

      if (index >= total) return;

      results[index] = await job(items[index], index);

      completed += 1;
      onProgress?.({ completed, total });
    }
  }

  await Promise.all(
    Array.from({ length: windowSize }, () => runWorker()),
  );

  return results;
}
