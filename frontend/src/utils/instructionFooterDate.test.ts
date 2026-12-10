import { test } from "node:test";
import assert from "node:assert/strict";
import { formatInstructionFooterDate } from "./instructionFooterDate.ts";

test("UTC date just before Ulaanbaatar midnight stays same day", () => {
  assert.equal(formatInstructionFooterDate("2026-11-10T15:59:59.9999999"), "2026-11-10");
});

test("UTC datetime2 without timezone rolls into next day in Ulaanbaatar", () => {
  assert.equal(formatInstructionFooterDate("2026-11-10T18:12:18.5163873"), "2026-11-11");
});

test("UTC Z and explicit offsets describe the same instant", () => {
  assert.equal(formatInstructionFooterDate("2026-11-10T18:12:18Z"), "2026-11-11");
  assert.equal(formatInstructionFooterDate("2026-11-11T02:12:18+08:00"), "2026-11-11");
});

test("date-only and missing values are not fabricated", () => {
  assert.equal(formatInstructionFooterDate("2026-11-10"), "2026-11-10");
  assert.equal(formatInstructionFooterDate(null), "");
  assert.equal(formatInstructionFooterDate("bad input"), "");
});
