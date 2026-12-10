import { test } from "node:test";
import assert from "node:assert/strict";

import {
  LOCAL_OPTIONS,
  UNLISTED_SUFFIX,
  codedOptionsFor,
  codedOptionsWithCurrent,
  containsValue,
  formatMultiValue,
  isMultiValueColumn,
  multiOptionsWithCurrent,
  optionsFor,
  optionsWithCurrent,
  parseMultiValue,
  toggleMultiValue,
} from "./referenceColumnOptions.ts";

/* ------------------------------------------------------------------ */
/* Which list a column uses                                            */
/* ------------------------------------------------------------------ */

test("the backend's own list always wins", () => {
  /*
   * So a registry that later gains a CHECK for employees.Position
   * takes over silently, and the local entry becomes dead weight
   * rather than an override fighting it.
   */
  assert.deepEqual(
    optionsFor("employees", { name: "Position", options: ["A", "B"] }),
    ["A", "B"],
  );
});

test("Position falls back to the local list", () => {
  assert.deepEqual(optionsFor("employees", { name: "Position" }), [
    "Hydrogeologist",
    "Supervisor",
  ]);

  assert.deepEqual(
    optionsFor("employees", { name: "Position", options: null }),
    ["Hydrogeologist", "Supervisor"],
  );
});

test("an empty list from the backend is not a list", () => {
  // [] would otherwise render a dropdown with only the blank option.
  assert.deepEqual(optionsFor("employees", { name: "Position", options: [] }), [
    "Hydrogeologist",
    "Supervisor",
  ]);
});

test("a column with no list anywhere stays free text", () => {
  assert.equal(optionsFor("employees", { name: "Name" }), null);
  assert.equal(optionsFor("departments", { name: "Name" }), null);
});

test("the local list is scoped to its own table", () => {
  // A Position column on some other table is not this one.
  assert.equal(optionsFor("clients", { name: "Position" }), null);
});

test("the two positions match what General Info looks for", () => {
  /*
   * GeneralInfoCards splits employees by comparing
   * position.toLowerCase() against these exact words. If this list
   * and that comparison ever drift, the hydrogeologist and supervisor
   * dropdowns on General Info silently come up empty.
   */
  const lowered = LOCAL_OPTIONS["employees.Position"].map((value) =>
    value.toLowerCase(),
  );

  assert.deepEqual(lowered.sort(), ["hydrogeologist", "supervisor"]);
});

/* ------------------------------------------------------------------ */
/* Not clearing what is already there                                  */
/* ------------------------------------------------------------------ */

const POSITIONS = ["Hydrogeologist", "Supervisor"];

test("a listed value renders just the list", () => {
  assert.deepEqual(optionsWithCurrent(POSITIONS, "Supervisor"), [
    { value: "Hydrogeologist", label: "Hydrogeologist" },
    { value: "Supervisor", label: "Supervisor" },
  ]);
});

test("an unlisted value is kept, marked, and put first", () => {
  /*
   * The hazard this exists for: without the extra option the select
   * matches nothing, the browser shows blank, and the next save of
   * any other column on that row writes the blank back - clearing a
   * position nobody touched.
   */
  const options = optionsWithCurrent(POSITIONS, "Driller");

  assert.equal(options.length, 3);
  assert.equal(options[0].value, "Driller");
  assert.equal(options[0].isUnlisted, true);
  assert.equal(options[0].label, `Driller${UNLISTED_SUFFIX}`);
});

test("the unlisted option keeps the raw value, marker in the label only", () => {
  // Saving it must write "Driller" back, not "Driller (not a listed value)".
  assert.equal(optionsWithCurrent(POSITIONS, "Driller")[0].value, "Driller");
});

test("nothing stored adds nothing", () => {
  assert.equal(optionsWithCurrent(POSITIONS, null).length, 2);
  assert.equal(optionsWithCurrent(POSITIONS, undefined).length, 2);
  assert.equal(optionsWithCurrent(POSITIONS, "").length, 2);
});

test("matching is exact, so different casing shows as unlisted", () => {
  /*
   * A <select> matches its value exactly, so "supervisor" against an
   * offered "Supervisor" must still be added or the row would blank.
   * Worth seeing too: General Info's own matching is
   * case-insensitive, so the two behave alike there and differently
   * here.
   */
  const options = optionsWithCurrent(POSITIONS, "supervisor");

  assert.equal(options.length, 3);
  assert.equal(options[0].value, "supervisor");
});

test("a numeric stored value is compared as text", () => {
  // Options are strings; a Number column could still carry one.
  const options = optionsWithCurrent(["1", "2"], 1);

  assert.equal(options.length, 2);
  assert.equal(optionsWithCurrent(["1", "2"], 3).length, 3);
});

test("an empty option list still surfaces the stored value", () => {
  const options = optionsWithCurrent([], "Driller");

  assert.deepEqual(options.map((option) => option.value), ["Driller"]);
});

/* ------------------------------------------------------------------ */
/* Columns holding more than one value                                 */
/* ------------------------------------------------------------------ */

test("Position holds several roles; other list columns hold one", () => {
  assert.equal(isMultiValueColumn("employees", { name: "Position" }), true);

  // The CHECK-constrained columns are still one value each.
  assert.equal(
    isMultiValueColumn("drilling-diameters", { name: "Usage" }),
    false,
  );
  assert.equal(isMultiValueColumn("clients", { name: "Position" }), false);
});

test("a single role parses as one value", () => {
  assert.deepEqual(parseMultiValue("Hydrogeologist"), ["Hydrogeologist"]);
});

test("both roles parse as two", () => {
  assert.deepEqual(parseMultiValue("Hydrogeologist, Supervisor"), [
    "Hydrogeologist",
    "Supervisor",
  ]);
});

test("spacing and trailing commas are tolerated", () => {
  /*
   * Much of this column was typed by hand before it became a list.
   */
  assert.deepEqual(parseMultiValue("Hydrogeologist,Supervisor"), [
    "Hydrogeologist",
    "Supervisor",
  ]);
  assert.deepEqual(parseMultiValue("  Hydrogeologist ,  Supervisor  "), [
    "Hydrogeologist",
    "Supervisor",
  ]);
  assert.deepEqual(parseMultiValue("Hydrogeologist,"), ["Hydrogeologist"]);
  assert.deepEqual(parseMultiValue("Hydrogeologist,,Supervisor"), [
    "Hydrogeologist",
    "Supervisor",
  ]);
});

test("nothing stored parses as no roles, not as one blank role", () => {
  assert.deepEqual(parseMultiValue(null), []);
  assert.deepEqual(parseMultiValue(undefined), []);
  assert.deepEqual(parseMultiValue(""), []);
  assert.deepEqual(parseMultiValue("   "), []);
  assert.deepEqual(parseMultiValue(","), []);
});

test("choosing nothing stores null, not an empty string", () => {
  /*
   * So an employee with no role recorded looks like every other empty
   * field in the database rather than a special case.
   */
  assert.equal(formatMultiValue([]), null);
  assert.equal(formatMultiValue(["", "  "]), null);
});

test("chosen roles are stored comma-separated", () => {
  assert.equal(
    formatMultiValue(["Hydrogeologist", "Supervisor"]),
    "Hydrogeologist, Supervisor",
  );
});

test("duplicates collapse", () => {
  assert.equal(formatMultiValue(["Supervisor", "Supervisor"]), "Supervisor");
});

test("what is stored parses back to what was chosen", () => {
  // The round trip is the thing that has to hold.
  for (const roles of [
    ["Hydrogeologist"],
    ["Supervisor"],
    ["Hydrogeologist", "Supervisor"],
    ["Driller", "Supervisor"],
  ]) {
    assert.deepEqual(parseMultiValue(formatMultiValue(roles)), roles);
  }
});

test("both roles fit the Text(100) column", () => {
  // The whole reason this needs no schema change.
  assert.ok(
    (formatMultiValue(["Hydrogeologist", "Supervisor"]) ?? "").length <= 100,
  );
});

/* How General Info finds its people */

test("an employee with one role is found by it", () => {
  assert.equal(containsValue("Hydrogeologist", "hydrogeologist"), true);
  assert.equal(containsValue("Hydrogeologist", "supervisor"), false);
});

test("an employee with both roles is found by either", () => {
  /*
   * The point of the whole change. The old comparison was equality
   * against the whole cell, so this person matched neither and
   * vanished from both dropdowns on General Info.
   */
  const both = "Hydrogeologist, Supervisor";

  assert.equal(containsValue(both, "hydrogeologist"), true);
  assert.equal(containsValue(both, "supervisor"), true);
});

test("matching ignores casing, as General Info always has", () => {
  assert.equal(containsValue("hydrogeologist", "Hydrogeologist"), true);
  assert.equal(containsValue("HYDROGEOLOGIST, Supervisor", "supervisor"), true);
});

test("a role is matched whole, never as part of another word", () => {
  /*
   * "Deputy Supervisor" is a different job. Were this a substring
   * search it would put that person in the supervisor dropdown.
   */
  assert.equal(containsValue("Deputy Supervisor", "supervisor"), false);
  assert.equal(containsValue("Deputy Supervisor, Supervisor", "supervisor"), true);
});

test("an employee with no role is found by nothing", () => {
  assert.equal(containsValue(null, "supervisor"), false);
  assert.equal(containsValue("", "supervisor"), false);
  assert.equal(containsValue("Driller", "supervisor"), false);
});

/* ------------------------------------------------------------------ */
/* Enum-backed integer columns                                         */
/* ------------------------------------------------------------------ */

test("CaseType and Category offer their enum members", () => {
  const caseType = codedOptionsFor("casing-equipment", { name: "CaseType" });
  const category = codedOptionsFor("casing-equipment", { name: "Category" });

  assert.equal(caseType?.length, 8);
  assert.equal(category?.length, 7);
});

test("the codes match Helper/Enums.cs exactly", () => {
  /*
   * These are not arbitrary. casingEquipment.ts maps CaseType to the
   * shape each joint is drawn as, and the masterfile importer finds
   * equipment by Category. A number out of step here would draw the
   * wrong thing and import the wrong row, with no error anywhere.
   */
  const caseType = codedOptionsFor("casing-equipment", { name: "CaseType" })!;

  assert.deepEqual(
    caseType.map((option) => `${option.value}=${option.label}`),
    [
      "0=None",
      "1=UpperCasing",
      "2=Crossover",
      "3=LowerCasing",
      "4=Centraliser",
      "5=Screen",
      "6=BottomCap",
      "7=HeadCap",
    ],
  );

  const category = codedOptionsFor("casing-equipment", { name: "Category" })!;

  assert.deepEqual(
    category.map((option) => `${option.value}=${option.label}`),
    [
      "0=None",
      "1=Casing",
      "2=Screen",
      "3=Centraliser",
      "4=Crossover",
      "5=BottomCap",
      "6=HeadCap",
    ],
  );
});

test("the codes stay inside what the database CHECK allows", () => {
  // CaseType BETWEEN 0 AND 7, Category BETWEEN 0 AND 6.
  for (const option of codedOptionsFor("casing-equipment", {
    name: "CaseType",
  })!) {
    assert.ok(option.value >= 0 && option.value <= 7);
  }

  for (const option of codedOptionsFor("casing-equipment", {
    name: "Category",
  })!) {
    assert.ok(option.value >= 0 && option.value <= 6);
  }
});

test("Crossover is pickable, since the reducer depends on it", () => {
  /*
   * resolveTubeShape turns Crossover into wideCasing, which is what
   * colours the reducer orange and what the section totals split on.
   */
  const caseType = codedOptionsFor("casing-equipment", { name: "CaseType" })!;

  assert.equal(caseType.find((o) => o.label === "Crossover")?.value, 2);
});

test("an ordinary column has no coded choices", () => {
  assert.equal(codedOptionsFor("casing-equipment", { name: "NameEn" }), null);
  assert.equal(codedOptionsFor("employees", { name: "Position" }), null);
});

test("a stored code outside the enum is kept and marked", () => {
  /*
   * The column was a free integer box for a long time, so a 99 may
   * well be sitting in it. Dropping it would blank the cell and the
   * next save would write that blank back.
   */
  const options = codedOptionsWithCurrent(
    codedOptionsFor("casing-equipment", { name: "CaseType" })!,
    99,
  );

  assert.equal(options.length, 9);
  assert.equal(options[0].value, 99);
  assert.match(options[0].label, /99/);
});

test("a code of zero is a real choice, not a blank", () => {
  // None = 0, which is a member of the enum like any other.
  const listed = codedOptionsFor("casing-equipment", { name: "CaseType" })!;

  assert.equal(codedOptionsWithCurrent(listed, 0).length, 8);
});

test("nothing stored adds nothing", () => {
  const listed = codedOptionsFor("casing-equipment", { name: "CaseType" })!;

  assert.equal(codedOptionsWithCurrent(listed, null).length, 8);
  assert.equal(codedOptionsWithCurrent(listed, undefined).length, 8);
  assert.equal(codedOptionsWithCurrent(listed, "").length, 8);
});

test("a stored value arriving as a string still matches", () => {
  // JSON and <select> both hand back strings.
  const listed = codedOptionsFor("casing-equipment", { name: "CaseType" })!;

  assert.equal(codedOptionsWithCurrent(listed, "2").length, 8);
});

/* ------------------------------------------------------------------ */
/* Ticking a box on and off                                            */
/* ------------------------------------------------------------------ */

const ROLES = ["Hydrogeologist", "Supervisor"];

test("ticking a box adds that role", () => {
  assert.equal(
    toggleMultiValue("Hydrogeologist", "Supervisor", true, ROLES),
    "Hydrogeologist, Supervisor",
  );
});

test("unticking removes it and leaves the rest", () => {
  assert.equal(
    toggleMultiValue("Hydrogeologist, Supervisor", "Hydrogeologist", false, ROLES),
    "Supervisor",
  );
});

test("unticking the last one stores null, not an empty string", () => {
  assert.equal(toggleMultiValue("Supervisor", "Supervisor", false, ROLES), null);
});

test("ticking the first role on an empty cell works", () => {
  assert.equal(
    toggleMultiValue(null, "Supervisor", true, ROLES),
    "Supervisor",
  );
  assert.equal(toggleMultiValue("", "Supervisor", true, ROLES), "Supervisor");
});

test("ticking something already ticked changes nothing", () => {
  assert.equal(
    toggleMultiValue("Supervisor", "Supervisor", true, ROLES),
    "Supervisor",
  );
});

test("unticking something not there changes nothing", () => {
  assert.equal(
    toggleMultiValue("Supervisor", "Hydrogeologist", false, ROLES),
    "Supervisor",
  );
});

test("the order stays fixed however the boxes are ticked", () => {
  /*
   * A cell that rewrites itself into a different order on every click
   * looks broken, and shows as a change when nothing meaningful moved.
   */
  const first = toggleMultiValue("Supervisor", "Hydrogeologist", true, ROLES);
  const second = toggleMultiValue("Hydrogeologist", "Supervisor", true, ROLES);

  assert.equal(first, "Hydrogeologist, Supervisor");
  assert.equal(second, "Hydrogeologist, Supervisor");
});

test("a role recorded before the list existed survives", () => {
  /*
   * "Driller" is not offered, so no box of its own would put it back.
   * Ticking an unrelated box must not quietly drop it.
   */
  assert.equal(
    toggleMultiValue("Driller", "Supervisor", true, ROLES),
    "Driller, Supervisor",
  );

  assert.equal(
    toggleMultiValue("Driller, Supervisor", "Supervisor", false, ROLES),
    "Driller",
  );
});

test("toggling is a whole-cell operation, so two clicks cannot race", () => {
  // Each call takes the stored value and returns the whole new value.
  let cell = toggleMultiValue(null, "Hydrogeologist", true, ROLES);
  cell = toggleMultiValue(cell, "Supervisor", true, ROLES);

  assert.equal(cell, "Hydrogeologist, Supervisor");
});

/* ------------------------------------------------------------------ */
/* Boxes for a multi-value cell                                        */
/* ------------------------------------------------------------------ */

test("both roles selected offers exactly the two boxes", () => {
  /*
   * The bug this replaced: optionsWithCurrent compared the whole cell
   * against the list, so "Hydrogeologist, Supervisor" matched nothing
   * and was offered as a third box reading
   * "Hydrogeologist, Supervisor (not a listed value)".
   */
  const boxes = multiOptionsWithCurrent(POSITIONS, "Hydrogeologist, Supervisor");

  assert.deepEqual(
    boxes.map((box) => box.value),
    ["Hydrogeologist", "Supervisor"],
  );
  assert.ok(boxes.every((box) => !box.isUnlisted));
});

test("one role selected offers the same two boxes", () => {
  const boxes = multiOptionsWithCurrent(POSITIONS, "Supervisor");

  assert.equal(boxes.length, 2);
  assert.ok(boxes.every((box) => !box.isUnlisted));
});

test("an empty cell offers the plain list", () => {
  assert.equal(multiOptionsWithCurrent(POSITIONS, null).length, 2);
  assert.equal(multiOptionsWithCurrent(POSITIONS, "").length, 2);
});

test("a value outside the list gets a box of its own, marked", () => {
  const boxes = multiOptionsWithCurrent(POSITIONS, "Driller");

  assert.equal(boxes.length, 3);
  assert.equal(boxes[0].value, "Driller");
  assert.equal(boxes[0].isUnlisted, true);
  assert.match(boxes[0].label, /Driller/);
});

test("a stray value mixed with offered ones adds only itself", () => {
  const boxes = multiOptionsWithCurrent(POSITIONS, "Driller, Supervisor");

  assert.deepEqual(
    boxes.map((box) => box.value),
    ["Driller", "Hydrogeologist", "Supervisor"],
  );
});

test("the same stray value twice is one box", () => {
  const boxes = multiOptionsWithCurrent(POSITIONS, "Driller, Driller");

  assert.equal(boxes.length, 3);
});

test("spacing in the stored value does not invent a box", () => {
  // "Hydrogeologist,Supervisor" with no space is the same two roles.
  const boxes = multiOptionsWithCurrent(POSITIONS, "Hydrogeologist,Supervisor");

  assert.equal(boxes.length, 2);
});
