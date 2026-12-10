import { test } from "node:test";
import assert from "node:assert/strict";

import {
  EMPTY,
  formatBags,
  formatCoordinate,
  formatDate,
  formatDateTime,
  formatInchFraction,
  formatStoredDepth,
  formatTime,
  inchToMm,
  isBlank,
  toDateInputValue,
  todayLocalDate,
  withUnit,
} from "./format.ts";

/* Coordinates (TC-GEN-202, TC-DRIL-202, TC-REAM-202, TC-TUB-202) */

test("a coordinate is grouped and carries two decimals", () => {
  assert.equal(formatCoordinate(421171.5), "421,171.50");
  assert.equal(formatCoordinate("421171.5"), "421,171.50");
  assert.equal(formatCoordinate(0), "0.00");
});

test("a missing coordinate is a dash, never 0", () => {
  assert.equal(formatCoordinate(null), EMPTY);
  assert.equal(formatCoordinate(undefined), EMPTY);
  assert.equal(formatCoordinate(""), EMPTY);
  assert.equal(formatCoordinate("not a number"), EMPTY);
});

test("zero is not blank, because 0 m is the ground surface", () => {
  assert.equal(isBlank(0), false);
  assert.equal(isBlank(""), true);
  assert.equal(isBlank("  "), true);
  assert.equal(isBlank(null), true);
  assert.equal(isBlank(Number.NaN), true);
});

/* Stored depths (TC-INP-205, TC-CR-402) */

test("the third decimal is kept when it carries information", () => {
  assert.equal(formatStoredDepth(132.345), "132.345");
  assert.equal(formatStoredDepth(132), "132.00");
  assert.equal(formatStoredDepth(132.5), "132.50");
});

/* Units on blanks (TC-FR-105) */

test("a unit is never printed on a missing value", () => {
  assert.equal(withUnit(EMPTY, "m"), EMPTY);
  assert.equal(withUnit("120.50", "m"), "120.50 m");
});

/* Bag counts (TC-LOG-507, TC-CR-302) */

test("a part bag is kept rather than rounded up", () => {
  assert.equal(formatBags(2.5), "2.5");
  assert.equal(formatBags(3), "3");
  assert.equal(formatBags(0), "0");
  assert.equal(formatBags(null), EMPTY);
});

/* Dates and times (TC-INP-301, TC-INP-410, TC-INP-602, TC-AIR-202) */

test("a timestamp is split without passing through the local timezone", () => {
  // The hole is logged in Ulaanbaatar; the date must not shift.
  assert.equal(formatDate("2026-03-05T00:00:00"), "2026-03-05");
  assert.equal(formatDateTime("2026-10-08T08:00:00"), "2026-10-08 08:00");
  assert.equal(formatTime("08:00:00"), "08:00");
  assert.equal(formatTime("2026-10-08T08:00:00"), "08:00");
});

test("a date box receives just the date part", () => {
  assert.equal(toDateInputValue("2026-10-08T00:00:00"), "2026-10-08");
  assert.equal(toDateInputValue(null), "");
});

test("a blank timestamp is a dash", () => {
  assert.equal(formatDate(null), EMPTY);
  assert.equal(formatDateTime(""), EMPTY);
  assert.equal(formatTime(undefined), EMPTY);
});

test("today is taken locally, so an early shift is not dated yesterday", () => {
  // 07:00 on 8 October in UTC+8 is still 23:00 on the 7th in UTC.
  const earlyShift = new Date(2026, 9, 8, 7, 0, 0);
  assert.equal(todayLocalDate(earlyShift), "2026-10-08");

  // And just after midnight, where toISOString would report the 7th.
  const justAfterMidnight = new Date(2026, 9, 8, 0, 30, 0);
  assert.equal(todayLocalDate(justAfterMidnight), "2026-10-08");
});

/* Drilling sizes (TC-DRIL-204, TC-REAM-204) */

test("a decimal drilling size reads as the fraction the driller uses", () => {
  assert.equal(formatInchFraction(4.75), "4 3/4");
  assert.equal(formatInchFraction(8.5), "8 1/2");
  assert.equal(formatInchFraction(12.25), "12 1/4");
  assert.equal(formatInchFraction(6), "6");
  assert.equal(formatInchFraction(0.5), "1/2");
});

test("a size already written as a fraction is left alone", () => {
  assert.equal(formatInchFraction("4 3/4"), "4 3/4");
});

test("a size is converted to millimetres from either notation", () => {
  assert.equal(inchToMm(4.75), "120.65");
  assert.equal(inchToMm("4 3/4"), "120.65");
  assert.equal(inchToMm(null), EMPTY);
});
