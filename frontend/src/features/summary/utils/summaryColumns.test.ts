import { test } from "node:test";
import assert from "node:assert/strict";

import { SUMMARY_COLUMNS, SUMMARY_GROUPS } from "./summaryColumns.ts";
import { escapeCsvField, toSummaryCsv } from "./summaryCsv.ts";

import { buildSummaryRow } from "./summaryRow.ts";
import type { SummaryReference } from "./summaryRowTypes.ts";

const reference: SummaryReference = {
  rigs: [{ id: "RIG1", name: "P9000_O8" }],
  subcontractors: [{ id: "SC1", name: "Ordgeo, LLC" }],
  screenMaterials: [],
  gravelSizes: [],
  clayPlugTypes: [],
  completionPhases: [],
  suppliers: [],
  diameters: [],
  tubingSizes: [],
};

function row(sequence = 1) {
  return buildSummaryRow(
    {
      project: { projectId: "IZO_456" },
      hole: {
        holeId: "IZO_456_064_47_B",
        projectId: "IZO_456",
        holePurpose: "Technology",
        subPurpose: "Injector",
      },
      generalInfo: {
        id: "G1",
        projectId: "IZO_456",
        drillHoleId: "H1",
        rigId: "RIG1",
        subContractorId: "SC1",
        isCoring: false,
      },
      tubing: null,
      completion: null,
      inputReport: null,
      logCompletion: null,
      caliper: null,
    },
    reference,
    sequence,
  );
}

test("every column key is unique", () => {
  const keys = SUMMARY_COLUMNS.map((column) => column.key);

  assert.equal(new Set(keys).size, keys.length);
});

test("every group has at least one column", () => {
  for (const group of SUMMARY_GROUPS) {
    assert.ok(group.columns.length > 0, `${group.label} has no columns`);
  }
});

test("the flattened list matches the groups", () => {
  const fromGroups = SUMMARY_GROUPS.reduce(
    (total, group) => total + group.columns.length,
    0,
  );

  assert.equal(SUMMARY_COLUMNS.length, fromGroups);
});

test("every column renders a string for a completely empty row", () => {
  const empty = buildSummaryRow(
    {
      project: { projectId: "P" },
      hole: { holeId: "H", projectId: "P" },
      generalInfo: null,
      tubing: null,
      completion: null,
      inputReport: null,
      logCompletion: null,
      caliper: null,
    },
    reference,
    1,
  );

  for (const column of SUMMARY_COLUMNS) {
    const value = column.value(empty);

    assert.equal(
      typeof value,
      "string",
      `${column.key} did not render a string`,
    );

    // Nothing should leak "undefined", "null" or "NaN" onto the sheet.
    assert.doesNotMatch(
      value,
      /undefined|null|NaN/,
      `${column.key} rendered ${value}`,
    );
  }
});

test("core is tri-state: yes, no, and never recorded", () => {
  const column = SUMMARY_COLUMNS.find((item) => item.key === "core");
  assert.ok(column);

  const base = row();

  assert.equal(column.value({ ...base, hasCore: true }), "Yes");
  assert.equal(column.value({ ...base, hasCore: false }), "No");
  assert.equal(column.value({ ...base, hasCore: null }), "-");
});

test("a field with a comma is quoted", () => {
  assert.equal(escapeCsvField("Ordgeo, LLC"), '"Ordgeo, LLC"');
});

test("a field with a quote has its quotes doubled", () => {
  assert.equal(escapeCsvField('12 1/4" bit'), '"12 1/4"" bit"');
});

test("a plain field is left alone", () => {
  assert.equal(escapeCsvField("P9000_O8"), "P9000_O8");
});

test("the CSV carries both header rows before the data", () => {
  const lines = toSummaryCsv([row()]).split("\n");

  assert.equal(lines.length, 3);

  // The group row names each group once, over its first column.
  assert.ok(lines[0].startsWith("Well ID,"));
  assert.ok(lines[0].includes("Drilling"));
  assert.ok(lines[0].includes("Development"));

  // The header row names every column.
  assert.ok(lines[1].includes("Final Well ID"));
  assert.ok(lines[1].includes("Project Depth"));
});

test("the group row has one cell per column", () => {
  const lines = toSummaryCsv([]).split("\n");

  // Counting commas is enough here: no group label contains one.
  assert.equal(
    lines[0].split(",").length,
    SUMMARY_COLUMNS.length,
  );
});

test("a blank cell exports as empty, not as the screen's dash", () => {
  const lines = toSummaryCsv([row()]).split("\n");
  const cells = lines[2].split(",");

  // The subcontractor carries a comma, so the data row is parsed
  // loosely here; what matters is that no cell is a bare dash.
  assert.ok(!cells.includes("-"));
});

test("a field containing a comma survives the round trip quoted", () => {
  const csv = toSummaryCsv([row()]);

  assert.ok(csv.includes('"Ordgeo, LLC"'));
});

/* ------------------------------------------------------------------ */
/* The layout matches the workbook                                     */
/* ------------------------------------------------------------------ */

/**
 * The "following" tab's own columns, A to BW, read straight off the
 * workbook. B is unlabelled there and is skipped; the Tests group,
 * BY to CS, is out of scope until something records those runs.
 *
 * This is the contract: if a column is added, removed or reordered,
 * this test says so rather than letting the sheet quietly drift.
 */
const WORKBOOK_LAYOUT: { group: string; columns: number }[] = [
  { group: "Well ID", columns: 5 }, //          A, C-F
  { group: "Drilling", columns: 13 }, //        G-S
  { group: "Casing / Screen", columns: 10 }, // T-AC
  { group: "Gravel", columns: 6 }, //           AD-AI
  { group: "Clay plug", columns: 7 }, //        AJ-AP
  { group: "Cement plug", columns: 7 }, //      AQ-AW
  { group: "Circulation", columns: 4 }, //      AX-BA
  { group: "Gel Cement", columns: 6 }, //       BB-BG
  { group: "Head cementing", columns: 4 }, //   BH-BK
  { group: "Development", columns: 9 }, //      BL-BT
  { group: "Logging Phase 4", columns: 3 }, //  BU-BW
];

test("the groups match the workbook, in the workbook's order", () => {
  assert.deepEqual(
    SUMMARY_GROUPS.map((group) => ({
      group: group.label,
      columns: group.columns.length,
    })),
    WORKBOOK_LAYOUT,
  );
});

test("the sheet is 74 columns wide, as the workbook is", () => {
  assert.equal(SUMMARY_COLUMNS.length, 74);
});

test("each filling group carries exactly the columns the workbook gives it", () => {
  const labelsOf = (groupLabel: string) =>
    SUMMARY_GROUPS.find((group) => group.label === groupLabel)?.columns.map(
      (column) => column.label,
    );

  // Gravel measures its pack above the screen and has no curing column.
  assert.deepEqual(labelsOf("Gravel"), [
    "Type (mm)",
    "Theoretical (kg)",
    "Caliper (kg)",
    "Used (kg)",
    "Above Screens (m)",
    "Time (h)",
  ]);

  // Clay swells rather than sets.
  assert.deepEqual(labelsOf("Clay plug"), [
    "Type",
    "Theoretical (kg)",
    "Caliper (kg)",
    "Used (kg)",
    "Thickness",
    "Time (h)",
    "Swelling (h)",
  ]);

  // The cements carry a density; neither names a product.
  assert.deepEqual(labelsOf("Cement plug"), [
    "Theoretical (kg)",
    "Caliper (kg)",
    "Used (kg)",
    "Density",
    "Thickness (m)",
    "Time (h)",
    "Cement setting",
  ]);

  assert.deepEqual(labelsOf("Gel Cement"), [
    "Theoretical (kg)",
    "Caliper (kg)",
    "Used (kg)",
    "Density",
    "Thickness (m)",
    "Time (h)",
  ]);

  // Head cementing is the one block with no caliper and no time.
  assert.deepEqual(labelsOf("Head cementing"), [
    "Theoretical",
    "Used",
    "Density",
    "Thickness",
  ]);
});

test("the Tests group is not present", () => {
  const labels = SUMMARY_GROUPS.map((group) => group.label.toLowerCase());

  assert.ok(!labels.includes("tests"));
  assert.ok(
    !SUMMARY_COLUMNS.some((column) =>
      /drawdown|transmissivity|storativity|flowmeter/i.test(column.label),
    ),
  );
});

test("a percentage column renders a fraction as a percent", () => {
  const column = SUMMARY_COLUMNS.find((item) => item.key === "finalDeviation");
  assert.ok(column);

  const base = row();

  assert.equal(column.value({ ...base, finalDeviation: 0.0104 }), "1.04%");
  assert.equal(column.value({ ...base, finalDeviation: null }), "-");
});
