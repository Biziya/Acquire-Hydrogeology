import assert from "node:assert/strict";
import { test } from "node:test";

import { formatVerifiedAt, initials, isRejected } from "./currentUser.ts";

test("initials are the first two letters of the display name", () => {
  assert.equal(initials({ username: "X\\y", displayName: "Bek" }), "BE");
  assert.equal(initials({ username: "X\\y", displayName: "Ann Bee" }), "AN");
});

test("without a display name, initials come from the account after the domain", () => {
  assert.equal(initials({ username: "CORP\\a.purev" }), "AP");
  assert.equal(initials({ username: "jsmith" }), "JS");
  assert.equal(initials({ username: "" }), "?");
});

test("only 401 and 403 reject the identity", () => {
  assert.equal(isRejected(401), true);
  assert.equal(isRejected(403), true);
  assert.equal(isRejected(0), false);
  assert.equal(isRejected(502), false);
});

test("verifiedAt is shown as the local date and time", () => {
  const iso = "2026-12-10T08:00:00Z";
  assert.equal(formatVerifiedAt(iso), new Date(iso).toLocaleString());
  assert.equal(formatVerifiedAt("not a date"), "not a date");
});
