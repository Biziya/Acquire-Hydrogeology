import assert from "node:assert/strict";
import test from "node:test";
import { concreteApronInstruction, concreteApronLabel } from "./concreteApron.ts";

test("Concrete Apron labels follow the selected language", () => {
  assert.equal(concreteApronLabel("en"), "Concrete Apron");
  assert.equal(concreteApronLabel("mn"), "Бетон тавцан");
  assert.equal(concreteApronLabel("fr"), "Dalle en béton");
});

test("Only the selected language is used for the construction instruction", () => {
  assert.equal(concreteApronInstruction("en"), "Build a Concrete Apron.");
  assert.equal(concreteApronInstruction("mn"), "Бетон тавцан барих.");
  assert.equal(concreteApronInstruction("fr"), "Construire une dalle en béton.");
});
