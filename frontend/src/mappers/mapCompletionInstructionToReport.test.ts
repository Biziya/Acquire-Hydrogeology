import { test } from "node:test";
import assert from "node:assert/strict";

import { mapCompletionInstructionToReport } from "./mapCompletionInstructionToReport.ts";

/*
 * The top-info box on the completion instruction sheet, through the
 * real mapper. The label and the L/m figure are deliberately driven by
 * different numbers - the nominal size is what gets ordered, the
 * outside diameter is what the annulus is worked out from - so they
 * are pinned together here rather than only in casingDiameter.test.ts.
 */

type Params = Parameters<typeof mapCompletionInstructionToReport>[0];

function topInfo(
  tubing: { diameterDn: number | null; diameterOd: number | null },
  drillingDiameter: Params["drillingDiameter"] = {
    id: "D1",
    value: "8.5",
    unit: "inch",
  } as Params["drillingDiameter"],
) {
  const model = mapCompletionInstructionToReport({
    completionInstruction: {
      id: "CI1",
      drillHoleId: "H1",
      fillingMaterials: [],
    },
    tubingInstruction: { id: "T1", drillHoleId: "H1", intervals: [], ...tubing },

    project: { projectId: "IZO_450" },
    drillHole: { holeId: "H1", x: null, y: null, z: null },

    subContractor: null,
    hydrogeologist: null,
    supervisor: null,

    rig: null,
    drillingDiameter,
    casingDiameter: null,

    generalInfo: { id: "G1", projectId: "IZO_450", drillHoleId: "H1" },
  } as unknown as Params);

  return model.topInfo;
}

test("a nominal casing size is printed with its OD beside it", () => {
  const info = topInfo({ diameterDn: 100, diameterOd: null });

  assert.equal(info.casingLabel, "DN 100 (113 mm)");
});

test("the L/m figure still comes from the OD, not the DN", () => {
  /*
   * 113 mm holds 10 L/m. DN 100 read as millimetres would give 8,
   * understating the annulus by a fifth.
   */
  const info = topInfo({ diameterDn: 100, diameterOd: null });

  assert.equal(info.casingLm, 10);
  assert.equal(info.casingMm, 113);
});

test("a recorded OD is believed over the conversion table", () => {
  const info = topInfo({ diameterDn: 100, diameterOd: 110 });

  assert.equal(info.casingLabel, "DN 100 (110 mm)");
  assert.equal(info.casingMm, 110);
});

test("an OD with no nominal size says so", () => {
  const info = topInfo({ diameterDn: null, diameterOd: 113 });

  assert.equal(info.casingLabel, "OD 113 mm");
  assert.equal(info.casingMm, 113);
});

test("a nominal size the table cannot convert is still printed", () => {
  const info = topInfo({ diameterDn: 200, diameterOd: null });

  assert.equal(info.casingLabel, "DN 200");

  // Nothing to compute the annulus from, so no invented volume.
  assert.equal(info.casingMm, 0);
  assert.equal(info.casingLm, 0);
});

test("no casing recorded prints blank rather than 0 mm", () => {
  const info = topInfo({ diameterDn: null, diameterOd: null });

  assert.equal(info.casingLabel, "");
  assert.equal(info.casingMm, 0);
});

test("the drilled row is unchanged and still converts inches to mm", () => {
  // 8.5 inch is 215.90 mm, which holds 37 L/m.
  const info = topInfo({ diameterDn: 100, diameterOd: null });

  assert.equal(info.drilledMm, 215.9);
  assert.equal(info.drilledLm, 37);
});

test("material suppliers are resolved from General Info reference IDs", () => {
  const result = mapCompletionInstructionToReport({
    completionInstruction: { id: "C1", drillHoleId: "H1", fillingMaterials: [] },
    tubingInstruction: { id: "T1", drillHoleId: "H1", intervals: [], diameterDn: 100, diameterOd: 113 },
    project: { projectId: "P1" },
    drillHole: { holeId: "H1", x: null, y: null, z: null },
    subContractor: null, hydrogeologist: null, supervisor: null,
    rig: null, drillingDiameter: null, casingDiameter: null,
    suppliers: [
      { id: "GR", name: "Gravel Supplier" },
      { id: "CL", name: "Clay Supplier" },
      { id: "CM", name: "Cement Supplier" },
      { id: "GC", name: "Gel Supplier" },
    ],
    generalInfo: {
      id: "G1", projectId: "P1", drillHoleId: "H1",
      gravelSupplierId: "GR", claySupplierId: "CL",
      cemenetSupplierId: "CM", gelCementSupplierId: "GC",
    },
  } as unknown as Params);
  assert.deepEqual(result.materialSuppliers, {
    gravel: "Gravel Supplier", clay: "Clay Supplier",
    cement: "Cement Supplier", gelCement: "Gel Supplier",
  });
});


test("Completion hole depth uses requested drilling depth, not actual or reaming depth", () => {
  const result = mapCompletionInstructionToReport({
    completionInstruction: { id: "C1", drillHoleId: "H1", fillingMaterials: [] },
    tubingInstruction: { id: "T1", drillHoleId: "H1", intervals: [], groundLevelDepth: 190 },
    project: { projectId: "P1" },
    drillHole: { holeId: "H1", maxDepth: 180 },
    subContractor: null, hydrogeologist: null, supervisor: null,
    rig: null, drillingDiameter: null, casingDiameter: null,
    generalInfo: { id: "G1", projectId: "P1", drillHoleId: "H1", finalDepthInstruction: 170, reamingDepthInstruction: 185 },
  } as unknown as Params);
  assert.equal(result.diagramState.groundLevelDepth, 170);
});

test("Completion does not use realised depth when requested depth is missing", () => {
  const result = mapCompletionInstructionToReport({
    completionInstruction: { id: "C1", drillHoleId: "H1", fillingMaterials: [] },
    tubingInstruction: { id: "T1", drillHoleId: "H1", intervals: [], groundLevelDepth: 190 },
    project: { projectId: "P1" },
    drillHole: { holeId: "H1", maxDepth: 180 },
    subContractor: null, hydrogeologist: null, supervisor: null,
    rig: null, drillingDiameter: null, casingDiameter: null,
    generalInfo: { id: "G1", projectId: "P1", drillHoleId: "H1" },
  } as unknown as Params);
  assert.equal(result.diagramState.groundLevelDepth, null);
});
