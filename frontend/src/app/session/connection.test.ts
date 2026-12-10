import assert from "node:assert/strict";
import { test } from "node:test";

import { POLL_OFFLINE_MS, POLL_ONLINE_MS, connectionState, pollInterval } from "./connection.ts";

test("no failures is online", () => {
  assert.equal(connectionState(false, 0), "online");
});

test("a single failed check stays online", () => {
  assert.equal(connectionState(false, 1), "online");
});

test("two failures in a row is offline", () => {
  assert.equal(connectionState(false, 2), "offline");
  assert.equal(connectionState(false, 7), "offline");
});

test("the browser being offline wins over a good last check", () => {
  assert.equal(connectionState(true, 0), "offline");
});

test("polling speeds up while offline", () => {
  assert.equal(pollInterval("online"), POLL_ONLINE_MS);
  assert.equal(pollInterval("offline"), POLL_OFFLINE_MS);
});
