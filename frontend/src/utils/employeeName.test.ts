import { test } from "node:test";
import assert from "node:assert/strict";

import { employeeName, employeeNameById } from "./employeeName.ts";

test("both parts are joined with a single space", () => {
  assert.equal(
    employeeName({ firstName: "Bat", lastName: "Erdene" }),
    "Bat Erdene",
  );
});

test("only one part yields that part, with no stray space", () => {
  /*
   * These land beside a signature line on a printed sheet, where a
   * leading or trailing space is visible.
   */
  assert.equal(employeeName({ firstName: "Bat", lastName: null }), "Bat");
  assert.equal(employeeName({ firstName: "", lastName: "Erdene" }), "Erdene");
  assert.equal(employeeName({ lastName: "Erdene" }), "Erdene");
});

test("surrounding whitespace is trimmed off each part", () => {
  assert.equal(
    employeeName({ firstName: "  Bat ", lastName: " Erdene  " }),
    "Bat Erdene",
  );
});

test("a record with neither part falls back to the retired name", () => {
  /*
   * So the frontend can ship before the API starts sending the two
   * parts, rather than needing a flag day. Delete the fallback once
   * the column is gone.
   */
  assert.equal(employeeName({ name: "Bat Erdene" }), "Bat Erdene");
  assert.equal(
    employeeName({ firstName: null, lastName: null, name: "Bat Erdene" }),
    "Bat Erdene",
  );
});

test("the two parts win over the retired name", () => {
  // Once both arrive, the old column is ignored even if still sent.
  assert.equal(
    employeeName({ firstName: "Bat", lastName: "Erdene", name: "STALE" }),
    "Bat Erdene",
  );
});

test("one part plus a retired name uses the part, not the name", () => {
  /*
   * A half-populated record is still the newer shape; falling back
   * here would mix the two sources on one sheet.
   */
  assert.equal(
    employeeName({ firstName: "Bat", lastName: null, name: "STALE" }),
    "Bat",
  );
});

test("nothing recorded yields an empty string, never undefined", () => {
  /*
   * Every call site feeds a text node or a report field that wants a
   * string; "undefined" printed on an instruction sheet is the thing
   * being avoided.
   */
  assert.equal(employeeName(null), "");
  assert.equal(employeeName(undefined), "");
  assert.equal(employeeName({}), "");
  assert.equal(employeeName({ firstName: "   ", lastName: "  " }), "");
});

/* ------------------------------------------------------------------ */
/* Looking one up by id                                                */
/* ------------------------------------------------------------------ */

const EMPLOYEES = [
  { id: "1", firstName: "Bat", lastName: "Erdene" },
  { id: "2", firstName: "Nomin", lastName: "Tuya" },
];

test("an employee is found by id and named", () => {
  assert.equal(employeeNameById(EMPLOYEES, "2"), "Nomin Tuya");
});

test("an id nobody holds yields an empty string", () => {
  /*
   * A general info record can point at an employee who has since been
   * removed. A blank signature line is right; a crash is not.
   */
  assert.equal(employeeNameById(EMPLOYEES, "99"), "");
});

test("no id and no list are both empty, not errors", () => {
  assert.equal(employeeNameById(EMPLOYEES, null), "");
  assert.equal(employeeNameById(EMPLOYEES, undefined), "");
  assert.equal(employeeNameById(EMPLOYEES, ""), "");
  assert.equal(employeeNameById(null, "1"), "");
  assert.equal(employeeNameById([], "1"), "");
});

test("ids are matched exactly, not loosely", () => {
  // Ids are strings on the wire even though the column is now an int.
  assert.equal(employeeNameById(EMPLOYEES, "1"), "Bat Erdene");
  assert.equal(employeeNameById(EMPLOYEES, " 1"), "");
});
