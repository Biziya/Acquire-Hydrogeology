import { test } from "node:test";
import assert from "node:assert/strict";

import { buildSummaryRow } from "./summaryRow.ts";
import type { SummaryReference } from "./summaryRowTypes.ts";
import { SUMMARY_COLUMNS } from "./summaryColumns.ts";
import {
  filterSummaryColumns,
  hasSummaryColumnFilters,
  summaryCellMatches,
} from "./summaryColumnFilters.ts";

const reference: SummaryReference = {
  rigs: [], subcontractors: [], suppliers: [], screenMaterials: [],
  gravelSizes: [], clayPlugTypes: [], completionPhases: [],
  diameters: [], tubingSizes: [],
};

function makeRow(wellId: string) {
  return buildSummaryRow({
    project: { projectId: "IZO" },
    hole: { holeId: wellId, projectId: "IZO", holePurpose: "Technology", subPurpose: "Product" },
    generalInfo: null, tubing: null, completion: null, inputReport: null,
    logCompletion: null, caliper: null,
  }, reference, 1);
}

const a = { ...makeRow("PZO_001"), finalDepthM: 0, rig: "OrdGeo 10" };
const b = { ...makeRow("PZO_002"), finalDepthM: 167, rig: "OrdGeo 10", coreRecovery: 0.05 };
const c = { ...makeRow("PZO_003"), finalDepthM: null, rig: "OrdGeo 12" };
const rows = [a, b, c];

test("blank filters are ignored and do not mutate input", () => {
  assert.equal(hasSummaryColumnFilters({ wellId: " ", rig: "" }), false);
  assert.equal(hasSummaryColumnFilters({ rig: "OrdGeo" }), true);
  const result = filterSummaryColumns(rows, SUMMARY_COLUMNS, { rig: "   " });
  assert.deepEqual(result, rows);
  assert.notEqual(result, rows);
});

test("every workbook column is filterable using the same displayed value", () => {
  assert.equal(SUMMARY_COLUMNS.length, 74);
  for (const column of SUMMARY_COLUMNS) {
    const displayed = column.value(b);
    if (displayed !== "-") {
      assert.deepEqual(
        filterSummaryColumns([b], SUMMARY_COLUMNS, { [column.key]: displayed }),
        [b],
        column.key,
      );
    }
  }
});

test("text searches are case-insensitive, trimmed and AND across columns", () => {
  assert.deepEqual(
    filterSummaryColumns(rows, SUMMARY_COLUMNS, { wellId: " pZo_00", rig: "ordgeo 10" }),
    [a, b],
  );
  assert.deepEqual(
    filterSummaryColumns(rows, SUMMARY_COLUMNS, { wellId: "002", rig: "12" }),
    [],
  );
});

test("numeric comparisons and inclusive ranges run against displayed numbers", () => {
  assert.deepEqual(filterSummaryColumns(rows, SUMMARY_COLUMNS, { finalDepth: ">=167" }), [b]);
  assert.deepEqual(filterSummaryColumns(rows, SUMMARY_COLUMNS, { finalDepth: "0..167" }), [a, b]);
  assert.deepEqual(filterSummaryColumns(rows, SUMMARY_COLUMNS, { finalDepth: "<167" }), [a]);
  assert.deepEqual(filterSummaryColumns(rows, SUMMARY_COLUMNS, { finalDepth: "=0" }), [a]);
  assert.deepEqual(filterSummaryColumns(rows, SUMMARY_COLUMNS, { finalDepth: ">167" }), []);
  assert.equal(summaryCellMatches("1,200.00", ">=1000", true), true);
  assert.equal(summaryCellMatches("5.00%", ">4", true), true);
});

test("never-recorded is '-' and distinct from a real zero", () => {
  assert.deepEqual(filterSummaryColumns(rows, SUMMARY_COLUMNS, { finalDepth: "-" }), [c]);
  assert.deepEqual(filterSummaryColumns(rows, SUMMARY_COLUMNS, { finalDepth: "0" }), [a]);
  assert.equal(summaryCellMatches("-", "=0", true), false);
  assert.equal(summaryCellMatches("0.00", "-", true), false);
});

test("an invalid numeric query is not silently treated as a number", () => {
  assert.equal(summaryCellMatches("167.00", ">=banana", true), false);
  assert.equal(summaryCellMatches("OrdGeo 10", "ORDGEO", false), true);
});
