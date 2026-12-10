// Characterization tests: they pin today's behaviour ahead of a refactor.
// Expected values were captured by running the current code, not derived
// from what the code "should" do.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  findCaliperCurveIndex,
  findDepthCurveIndex,
  findWellValue,
  parseLas,
} from "./lasParser.ts";
import type { LasFile } from "../types/caliper.types.ts";

const BASIC_LAS = [
  "~Version Information",
  " VERS.   2.0 : CWLS LOG ASCII STANDARD",
  " WRAP.   NO  : One line per depth step",
  "~Well Information",
  "#comment line",
  " STRT.M   159.0 : START DEPTH",
  " STOP.M   161.0 : STOP DEPTH",
  " NULL.    -999.25 : NULL VALUE",
  " WELL.  ABC-1 : WELL NAME",
  " COMP.  ACME Corp : COMPANY",
  "~Curve Information",
  " DEPT.M        : Depth",
  " CAL.MM        : 4   No Description Available",
  " GR.GAPI       : Gamma",
  "~Parameter",
  " BHT.DEGC 35 : temp",
  "~A  DEPTH CAL GR",
  "159.0   120.5   55",
  "159.5\t-999.25  60",
  "   160.0    121.0    abc   ",
  "",
  "xyz foo",
  "160.5 122",
].join("\r\n");

const WRAPPED_LAS = [
  "~V",
  " VERS. 2.0 :",
  " WRAP. YES :",
  "~W",
  " NULL. -9999 :",
  "~C",
  " DEPT.M :",
  " CAL.IN :",
  " GR. :",
  "~A",
  "10.0",
  "5.0 30",
  "11.0 -9999",
  "40",
  "12.0",
].join("\n");

const lasWithCurves = (names: string[]): LasFile => ({
  version: "",
  isWrapped: false,
  nullValue: -999.25,
  well: [],
  curves: names.map((mnemonic, columnIndex) => ({
    mnemonic,
    unit: "",
    description: "",
    columnIndex,
  })),
  rows: [],
});

test("parseLas: CRLF file with version, well, curve, parameter and data sections", () => {
  assert.deepEqual(parseLas(BASIC_LAS), {
    version: "2.0",
    isWrapped: false,
    nullValue: -999.25,
    well: [
      { mnemonic: "STRT", unit: "M", value: "159.0", description: "START DEPTH" },
      { mnemonic: "STOP", unit: "M", value: "161.0", description: "STOP DEPTH" },
      { mnemonic: "NULL", unit: "", value: "-999.25", description: "NULL VALUE" },
      { mnemonic: "WELL", unit: "", value: "ABC-1", description: "WELL NAME" },
      { mnemonic: "COMP", unit: "", value: "ACME Corp", description: "COMPANY" },
    ],
    curves: [
      { mnemonic: "DEPT", unit: "M", description: "Depth", columnIndex: 0 },
      {
        mnemonic: "CAL",
        unit: "MM",
        description: "4   No Description Available",
        columnIndex: 1,
      },
      { mnemonic: "GR", unit: "GAPI", description: "Gamma", columnIndex: 2 },
    ],
    // Non-numeric tokens become NaN; an all-NaN line is skipped; short rows
    // are kept as-is; NULL markers are kept raw.
    rows: [
      [159, 120.5, 55],
      [159.5, -999.25, 60],
      [160, 121, Number.NaN],
      [160.5, 122],
    ],
  });
});

test("parseLas: wrapped data is regrouped by curve count, trailing partial row kept", () => {
  assert.deepEqual(parseLas(WRAPPED_LAS), {
    version: "2.0",
    isWrapped: true,
    nullValue: -9999,
    well: [{ mnemonic: "NULL", unit: "", value: "-9999", description: "" }],
    curves: [
      { mnemonic: "DEPT", unit: "M", description: "", columnIndex: 0 },
      { mnemonic: "CAL", unit: "IN", description: "", columnIndex: 1 },
      { mnemonic: "GR", unit: "", description: "", columnIndex: 2 },
    ],
    rows: [[10, 5, 30], [11, -9999, 40], [12]],
  });
});

test("parseLas: empty text", () => {
  assert.deepEqual(parseLas(""), {
    version: "",
    isWrapped: false,
    nullValue: -999.25,
    well: [],
    curves: [],
    rows: [],
  });
});

test("parseLas: malformed header lines, non-numeric NULL, unknown section", () => {
  const text = [
    "~W",
    " NULL. abc :",
    " noDot here : x",
    " .M 5 : empty mnemonic",
    "STRT.M:no value",
    "~X",
    " FOO.BAR baz : other",
    "~C",
    " CALI.MM : c",
  ].join("\n");
  assert.deepEqual(parseLas(text), {
    version: "",
    isWrapped: false,
    nullValue: -999.25,
    well: [
      { mnemonic: "NULL", unit: "", value: "abc", description: "" },
      { mnemonic: "STRT", unit: "M", value: "", description: "no value" },
    ],
    curves: [{ mnemonic: "CALI", unit: "MM", description: "c", columnIndex: 0 }],
    rows: [],
  });
});

test("parseLas: data before any curve section is not wrapped", () => {
  assert.deepEqual(parseLas("~A\n1 2 3\n4 5").rows, [
    [1, 2, 3],
    [4, 5],
  ]);
});

test("findWellValue: case-insensitive lookup, empty string when missing", () => {
  const las = parseLas(BASIC_LAS);
  assert.equal(findWellValue(las, "well"), "ABC-1");
  assert.equal(findWellValue(las, "COMP"), "ACME Corp");
  assert.equal(findWellValue(las, "missing"), "");
});

test("findDepthCurveIndex: DEPT/DEPTH/MD, else 0", () => {
  assert.equal(findDepthCurveIndex(lasWithCurves(["GR", "depth"])), 1);
  assert.equal(findDepthCurveIndex(lasWithCurves(["GR", "MD"])), 1);
  assert.equal(findDepthCurveIndex(lasWithCurves(["GR", "X"])), 0);
  assert.equal(findDepthCurveIndex(lasWithCurves([])), 0);
});

test("findCaliperCurveIndex: exact CAL first, then any CAL* prefix, else -1", () => {
  assert.equal(findCaliperCurveIndex(lasWithCurves(["DEPT", "CAL1", "cal"])), 2);
  assert.equal(findCaliperCurveIndex(lasWithCurves(["DEPT", "GR", "Cali"])), 2);
  assert.equal(findCaliperCurveIndex(lasWithCurves(["DEPT", "GR"])), -1);
  assert.equal(findCaliperCurveIndex(lasWithCurves([])), -1);
});
