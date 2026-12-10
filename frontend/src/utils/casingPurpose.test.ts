import { test } from "node:test";
import assert from "node:assert/strict";

import {
  contradictsPurpose,
  expectedReducer,
  reducerReason,
} from "./casingPurpose.ts";

/* ------------------------------------------------------------------ */
/* What the purpose implies                                            */
/* ------------------------------------------------------------------ */

test("a producer steps, so it has a reducer", () => {
  assert.equal(expectedReducer("Producer"), true);
});

test("an injector is one diameter, so it has none", () => {
  assert.equal(expectedReducer("Injector"), false);
});

test("the purpose is matched however it is cased or spaced", () => {
  assert.equal(expectedReducer("  PRODUCER "), true);
  assert.equal(expectedReducer("injector"), false);
});

test("a qualified purpose is still recognised", () => {
  // acQuire's SubPurpose is free text, so it carries suffixes.
  assert.equal(expectedReducer("Producer - deep"), true);
  assert.equal(expectedReducer("Injector (test)"), false);
});

test("an unrecognised purpose says nothing rather than guessing", () => {
  /*
   * Returning false here would quietly claim every observation and
   * piezometer hole has no reducer, which nobody has said.
   */
  assert.equal(expectedReducer("Observation"), null);
  assert.equal(expectedReducer("Piezometer"), null);
  assert.equal(expectedReducer(""), null);
  assert.equal(expectedReducer("   "), null);
  assert.equal(expectedReducer(null), null);
  assert.equal(expectedReducer(undefined), null);
});

/* ------------------------------------------------------------------ */
/* Saying why                                                          */
/* ------------------------------------------------------------------ */

test("the reason names the purpose it came from", () => {
  assert.match(reducerReason("Producer"), /producer steps/);
  assert.match(reducerReason("Injector"), /one diameter all the way down/);
});

test("an unrecognised purpose has no reason to give", () => {
  assert.equal(reducerReason("Observation"), null);
  assert.equal(reducerReason(null), null);
});

/* ------------------------------------------------------------------ */
/* Disagreement                                                        */
/* ------------------------------------------------------------------ */

test("a producer with no reducer contradicts its purpose", () => {
  assert.equal(contradictsPurpose("Producer", false), true);
});

test("an injector with a reducer contradicts its purpose", () => {
  assert.equal(contradictsPurpose("Injector", true), true);
});

test("a hole that agrees with its purpose does not", () => {
  assert.equal(contradictsPurpose("Producer", true), false);
  assert.equal(contradictsPurpose("Injector", false), false);
});

test("an unanswered reducer is not a contradiction", () => {
  /*
   * Never set is different from set wrongly. A new sheet would
   * otherwise open carrying a warning about a field nobody has
   * reached yet.
   */
  assert.equal(contradictsPurpose("Producer", undefined), false);
  assert.equal(contradictsPurpose("Producer", null), false);
});

test("an unrecognised purpose can never be contradicted", () => {
  assert.equal(contradictsPurpose("Observation", true), false);
  assert.equal(contradictsPurpose("Observation", false), false);
  assert.equal(contradictsPurpose(null, true), false);
});
