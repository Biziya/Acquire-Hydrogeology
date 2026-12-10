import { test } from "node:test";
import assert from "node:assert/strict";

import { createId } from "./createId.ts";

/*
 * createId exists because crypto.randomUUID is only exposed in a
 * secure context. Served from IIS over plain HTTP it is undefined,
 * and the app threw "crypto.randomUUID is not a function" on adding a
 * reference row. Dev never showed it: Vite serves on localhost, which
 * counts as secure.
 *
 * Each tier is therefore exercised with the ones above it removed,
 * because the tier that matters in production is the one that is
 * never reachable on a developer's machine.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Runs `body` with `globalThis.crypto` replaced, then puts it back. */
function withCrypto(replacement: unknown, body: () => void): void {
  const original = Object.getOwnPropertyDescriptor(globalThis, "crypto");

  Object.defineProperty(globalThis, "crypto", {
    value: replacement,
    configurable: true,
    writable: true,
  });

  try {
    body();
  } finally {
    if (original) Object.defineProperty(globalThis, "crypto", original);
    else delete (globalThis as { crypto?: unknown }).crypto;
  }
}

test("a secure context uses randomUUID", () => {
  withCrypto(
    { randomUUID: () => "11111111-2222-4333-8444-555555555555" },
    () => {
      assert.equal(createId(), "11111111-2222-4333-8444-555555555555");
    },
  );
});

test("plain HTTP falls back to getRandomValues", () => {
  /*
   * This is the production path on IIS over HTTP: getRandomValues is
   * available there, randomUUID is not.
   */
  withCrypto(
    {
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(0xab);
        return bytes;
      },
    },
    () => {
      const id = createId();

      assert.match(id, UUID);

      // Version 4 and the RFC 4122 variant bits must still be set.
      assert.equal(id[14], "4");
      assert.ok(["8", "9", "a", "b"].includes(id[19]));
    },
  );
});

test("the getRandomValues path does not repeat itself", () => {
  withCrypto(
    {
      getRandomValues: (bytes: Uint8Array) => {
        for (let i = 0; i < bytes.length; i += 1) {
          bytes[i] = Math.floor(Math.random() * 256);
        }
        return bytes;
      },
    },
    () => {
      const ids = new Set(Array.from({ length: 500 }, () => createId()));

      assert.equal(ids.size, 500);
    },
  );
});

test("no crypto at all still yields an id rather than throwing", () => {
  /*
   * The last resort. Not collision-proof, so it is marked "temp-" and
   * is recognisable if one ever reaches the database.
   */
  withCrypto(undefined, () => {
    const id = createId();

    assert.match(id, /^temp-\d+-[0-9a-z]+$/);
  });
});

test("a crypto object with neither function still yields an id", () => {
  // An old browser, or a polyfill that only filled in part of it.
  withCrypto({}, () => {
    assert.match(createId(), /^temp-/);
  });
});

test("ids are distinct on the real platform too", () => {
  const ids = new Set(Array.from({ length: 100 }, () => createId()));

  assert.equal(ids.size, 100);
});
