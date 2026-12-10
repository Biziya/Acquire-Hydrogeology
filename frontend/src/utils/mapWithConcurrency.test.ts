import { test } from "node:test";
import assert from "node:assert/strict";

import { mapWithConcurrency } from "./mapWithConcurrency.ts";

const tick = () => new Promise((resolve) => setTimeout(resolve, 1));

test("results keep the order of the input, not the order they finished", async () => {
  const items = [5, 1, 4, 2, 3];

  const results = await mapWithConcurrency(items, 3, async (value) => {
    // The slowest item is first, so a naive implementation that
    // collected results as they settled would reverse them.
    await new Promise((resolve) => setTimeout(resolve, value));
    return value * 10;
  });

  assert.deepEqual(results, [50, 10, 40, 20, 30]);
});

test("never runs more than the limit at once", async () => {
  let running = 0;
  let peak = 0;

  await mapWithConcurrency(
    Array.from({ length: 20 }, (_, index) => index),
    4,
    async () => {
      running += 1;
      peak = Math.max(peak, running);

      await tick();

      running -= 1;
      return null;
    },
  );

  assert.equal(peak, 4);
});

test("an empty list does no work at all", async () => {
  let calls = 0;

  const results = await mapWithConcurrency([], 4, async () => {
    calls += 1;
    return 1;
  });

  assert.deepEqual(results, []);
  assert.equal(calls, 0);
});

test("progress is reported once per item and ends at the total", async () => {
  const seen: number[] = [];

  await mapWithConcurrency(
    [1, 2, 3, 4, 5],
    2,
    async (value) => value,
    (progress) => seen.push(progress.completed),
  );

  assert.equal(seen.length, 5);
  assert.deepEqual([...seen].sort((a, b) => a - b), [1, 2, 3, 4, 5]);
});

test("a limit of zero still makes progress rather than deadlocking", async () => {
  const results = await mapWithConcurrency([1, 2, 3], 0, async (v) => v * 2);

  assert.deepEqual(results, [2, 4, 6]);
});

test("a limit larger than the list is harmless", async () => {
  const results = await mapWithConcurrency([1, 2], 50, async (v) => v + 1);

  assert.deepEqual(results, [2, 3]);
});
