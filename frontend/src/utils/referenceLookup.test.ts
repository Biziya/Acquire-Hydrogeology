import { test } from "node:test";
import assert from "node:assert/strict";

import {
  buildLookupOptions,
  coerceLookupValue,
  inferLookup,
  lookupFor,
  type ReferenceLookup,
} from "./referenceLookup.ts";

import type { ReferenceTableDefinition } from "../types/referenceTable.types.ts";

const DEPARTMENTS: ReferenceLookup = {
  table: "Department",
  valueColumn: "DepartmentId",
  labelColumn: "Name",
};

const ROWS = [
  { DepartmentId: 3, Name: "Hydrogeology" },
  { DepartmentId: 1, Name: "Drilling" },
  { DepartmentId: 2, Name: "Survey" },
];

/* ------------------------------------------------------------------ */
/* Building the list                                                   */
/* ------------------------------------------------------------------ */

test("each row becomes an option, value and label apart", () => {
  const options = buildLookupOptions(ROWS, DEPARTMENTS);

  // In label order, so the ids run 1, 3, 2.
  assert.deepEqual(options, [
    { value: "1", label: "Drilling" },
    { value: "3", label: "Hydrogeology" },
    { value: "2", label: "Survey" },
  ]);
});

test("options are sorted by label, not by id", () => {
  // A department list is read, not counted.
  const labels = buildLookupOptions(ROWS, DEPARTMENTS).map((o) => o.label);

  assert.deepEqual(labels, ["Drilling", "Hydrogeology", "Survey"]);
});

test("a blank name falls back to the id rather than an empty line", () => {
  const options = buildLookupOptions(
    [{ DepartmentId: 7, Name: null }, { DepartmentId: 8, Name: "" }],
    DEPARTMENTS,
  );

  assert.deepEqual(
    options.map((o) => o.label),
    ["7", "8"],
  );
});

test("a row with no key is not an option", () => {
  /*
   * Nothing can point at it, so offering it would let someone store a
   * foreign key of null while believing they had chosen something.
   */
  const options = buildLookupOptions(
    [
      { DepartmentId: null, Name: "Ghost" },
      { DepartmentId: "", Name: "Blank" },
      { DepartmentId: 1, Name: "Drilling" },
    ],
    DEPARTMENTS,
  );

  assert.deepEqual(options, [{ value: "1", label: "Drilling" }]);
});

test("a repeated key appears once", () => {
  const options = buildLookupOptions(
    [
      { DepartmentId: 1, Name: "Drilling" },
      { DepartmentId: 1, Name: "Drilling (old)" },
    ],
    DEPARTMENTS,
  );

  assert.equal(options.length, 1);
});

test("no rows at all gives an empty list rather than throwing", () => {
  assert.deepEqual(buildLookupOptions([], DEPARTMENTS), []);
  assert.deepEqual(buildLookupOptions(null, DEPARTMENTS), []);
  assert.deepEqual(buildLookupOptions(undefined, DEPARTMENTS), []);
});

/* ------------------------------------------------------------------ */
/* A value pointing at a department that is gone                       */
/* ------------------------------------------------------------------ */

test("an orphaned current value is kept, marked and labelled", () => {
  /*
   * An employee may carry a DepartmentId whose department has been
   * deleted. Dropping it would make the <select> show the blank
   * option, and the next save of any other column on that row would
   * quietly clear the department.
   */
  const options = buildLookupOptions(ROWS, DEPARTMENTS, 99);

  assert.equal(options[0].value, "99");
  assert.equal(options[0].isOrphan, true);
  assert.match(options[0].label, /99/);
  assert.match(options[0].label, /Department/);

  // The real ones are still there, after it.
  assert.equal(options.length, 4);
});

test("a current value that does exist is not duplicated or marked", () => {
  const options = buildLookupOptions(ROWS, DEPARTMENTS, 2);

  assert.equal(options.length, 3);
  assert.ok(options.every((o) => !o.isOrphan));
});

test("a current value matches across number and string forms", () => {
  // The row carries a number; a <select> hands back a string.
  assert.equal(buildLookupOptions(ROWS, DEPARTMENTS, "2").length, 3);
  assert.equal(buildLookupOptions(ROWS, DEPARTMENTS, 2).length, 3);
});

test("no current value adds nothing", () => {
  assert.equal(buildLookupOptions(ROWS, DEPARTMENTS, null).length, 3);
  assert.equal(buildLookupOptions(ROWS, DEPARTMENTS, undefined).length, 3);
  assert.equal(buildLookupOptions(ROWS, DEPARTMENTS, "").length, 3);
});

test("an orphaned id of zero is still kept", () => {
  /*
   * 0 is a real key in a table that uses it, and the blank-versus-zero
   * trap applies here as everywhere: "" means no department, 0 means
   * department 0.
   */
  const options = buildLookupOptions(ROWS, DEPARTMENTS, 0);

  assert.equal(options[0].value, "0");
  assert.equal(options[0].isOrphan, true);
});

/* ------------------------------------------------------------------ */
/* Reading a value back out of the select                              */
/* ------------------------------------------------------------------ */

test("the blank option stores null, never zero", () => {
  assert.equal(coerceLookupValue("", "Integer"), null);
  assert.equal(coerceLookupValue("", "Number"), null);
  assert.equal(coerceLookupValue("", "Text"), null);
});

test("a numeric column stores a number, not the string", () => {
  assert.equal(coerceLookupValue("3", "Integer"), 3);
  assert.equal(coerceLookupValue("3.5", "Number"), 3.5);
  assert.equal(coerceLookupValue("0", "Integer"), 0);
});

test("a text column keeps the string, leading zeros and all", () => {
  // "007" is a different key from 7 on a text column.
  assert.equal(coerceLookupValue("007", "Text"), "007");
  assert.equal(coerceLookupValue("DEP-1", "Text"), "DEP-1");
});

test("a non-numeric value on a numeric column is not turned into NaN", () => {
  /*
   * NaN serialises to null in JSON, which would clear the field
   * instead of letting the backend reject the value.
   */
  assert.equal(coerceLookupValue("DEP-1", "Integer"), "DEP-1");
});

/* ------------------------------------------------------------------ */
/* Working the link out from the registry, with no backend change      */
/* ------------------------------------------------------------------ */

/*
 * Built from the registry the deployed backend actually returns from
 * GetDefinitions. The shape matters: EVERY table's key column is
 * plainly "Id", so nothing can be matched by key column name. The
 * entity is in the SQL table name - HG_REF_Department - and that is
 * what the "DepartmentId" column has to be matched against.
 */
function table(
  key: string,
  sqlTable: string,
  columns: { name: string; kind: "Text" | "Number" | "Integer" }[],
): ReferenceTableDefinition {
  return {
    key,
    title: key,
    group: "People",
    table: sqlTable,
    keyColumn: "Id",
    orderBy: "Name",
    allowDelete: true,
    readOnlyReason: null,
    columns: columns.map((column) => ({
      ...column,
      label: column.name,
      required: false,
      maxLength: null,
      options: null,
    })),
  };
}

const REGISTRY: ReferenceTableDefinition[] = [
  table("employees", "HG_REF_Employee", [
    { name: "Name", kind: "Text" },
    { name: "Position", kind: "Text" },
    { name: "DepartmentId", kind: "Text" },
  ]),
  table("departments", "HG_REF_Department", [{ name: "Name", kind: "Text" }]),
  table("clients", "HG_REF_Client", [{ name: "Name", kind: "Text" }]),
  // One of the older tables, without the REF_ segment.
  table("screen-materials", "HG_ScreenMaterial", [
    { name: "Name", kind: "Text" },
  ]),
];

test("DepartmentId resolves to the departments table", () => {
  // The case this whole thing exists for.
  assert.deepEqual(inferLookup({ name: "DepartmentId" }, "employees", REGISTRY), {
    table: "departments",
    valueColumn: "Id",
    labelColumn: "Name",
  });
});

test("the entity name is matched past the schema prefix", () => {
  /*
   * HG_REF_Department and HG_ScreenMaterial both reduce to their
   * entity, so both prefixes work.
   */
  assert.equal(
    inferLookup({ name: "ScreenMaterialId" }, "employees", REGISTRY)?.table,
    "screen-materials",
  );
});

test("matching ignores case but is otherwise exact", () => {
  assert.ok(inferLookup({ name: "departmentid" }, "employees", REGISTRY));

  // No plural handling, no partial matching.
  assert.equal(inferLookup({ name: "DepartmentsId" }, "employees", REGISTRY), null);
  assert.equal(inferLookup({ name: "DeptId" }, "employees", REGISTRY), null);
});

test("a column not ending in Id is never a lookup", () => {
  assert.equal(inferLookup({ name: "Name" }, "employees", REGISTRY), null);
  assert.equal(inferLookup({ name: "Position" }, "employees", REGISTRY), null);
});

test("a bare Id column is not a lookup", () => {
  /*
   * "Id" with nothing before it is the row's own key, not a
   * reference. Nothing to match against, and matching everything
   * would be worse.
   */
  assert.equal(inferLookup({ name: "Id" }, "employees", REGISTRY), null);
});

test("a table never points at itself", () => {
  /*
   * Were a column called EmployeeId to appear on the employees table,
   * turning it into a dropdown of existing employees would make
   * adding one impossible - the new row's id is not in the list.
   */
  assert.equal(inferLookup({ name: "EmployeeId" }, "employees", REGISTRY), null);
});

test("an ambiguous entity name is refused rather than guessed", () => {
  const ambiguous = [
    ...REGISTRY,
    table("departments-old", "HG_Department", [{ name: "Name", kind: "Text" }]),
  ];

  assert.equal(
    inferLookup({ name: "DepartmentId" }, "employees", ambiguous),
    null,
  );
});

test("a column matching nothing infers nothing", () => {
  assert.equal(inferLookup({ name: "SupplierId" }, "employees", REGISTRY), null);
  assert.equal(inferLookup({ name: "DepartmentId" }, "employees", []), null);
});

test("a registry that does name its keys DepartmentId still works", () => {
  const named: ReferenceTableDefinition[] = [
    { ...REGISTRY[1], table: "SomethingElse", keyColumn: "DepartmentId" },
  ];

  assert.equal(
    inferLookup({ name: "DepartmentId" }, "employees", named)?.valueColumn,
    "DepartmentId",
  );
});

test("a target with no text column labels by its key", () => {
  /*
   * Still a dropdown of valid ids, which still stops a foreign key
   * that does not exist - just not a readable one.
   */
  const noName = [
    REGISTRY[0],
    table("departments", "HG_REF_Department", [
      { name: "SortOrder", kind: "Integer" },
    ]),
  ];

  assert.deepEqual(inferLookup({ name: "DepartmentId" }, "employees", noName), {
    table: "departments",
    valueColumn: "Id",
    labelColumn: "Id",
  });
});

test("nothing else in the real registry is turned into a dropdown", () => {
  /*
   * The risk of inferring rather than being told is a false positive.
   * Across every column of every table the backend returns, exactly
   * one resolves - and it is the right one.
   */
  const resolved: string[] = [];

  for (const definition of REGISTRY) {
    for (const column of definition.columns) {
      if (inferLookup(column, definition.key, REGISTRY)) {
        resolved.push(`${definition.key}.${column.name}`);
      }
    }
  }

  assert.deepEqual(resolved, ["employees.DepartmentId"]);
});

test("explicit metadata from the backend beats the guess", () => {
  const explicit = {
    name: "DepartmentId",
    lookup: { table: "Other", valueColumn: "Id", labelColumn: "Caption" },
  };

  assert.deepEqual(lookupFor(explicit, "employees", REGISTRY), explicit.lookup);
});

test("lookupFor falls back to the guess when there is no metadata", () => {
  assert.deepEqual(lookupFor({ name: "DepartmentId" }, "employees", REGISTRY), {
    table: "departments",
    valueColumn: "Id",
    labelColumn: "Name",
  });

  assert.equal(lookupFor({ name: "Name" }, "employees", REGISTRY), null);
});
