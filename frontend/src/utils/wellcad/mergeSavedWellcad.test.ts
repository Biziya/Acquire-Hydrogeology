import assert from "node:assert/strict";
import test from "node:test";
import { mergeSavedWellcadIntoDraft } from "./mergeSavedWellcad.ts";
import type { InputReportModel } from "../../types/inputReport.types";
import type { SavedWellcadFields } from "#features/wellcad-import/api.ts";

function draft(drillHoleId = "IZO_458_056_43_A_"): InputReportModel {
  return {
    id: "", drillHoleId,
    cementPlugTopM: null, clayPlugTopM: null, gravelTopM: null,
    topScreenRealisedM: null, bottomScreenRealisedM: null,
    drillingStartDateTime: null, drillingEndDateTime: null, finalDepthM: null,
    cementPlugDensity: null, gelCementDensity: null, headCementDensity: null,
    circulationVolumeM3: null, waterQualityAfterCirculation: "",
    refusalOrPenaltyCriteria: false, penaltyLateDailyReport: false,
    refusalPoorSetting: false, supplyOfCementTon: null, acceptanceDate: null,
    deviationScreenM: null, loggingPhase4Date: null,
    loggingPhase4Spr: null, loggingPhase4Dll3: null,
    developments: [], additionalWork: [],
  };
}
function imported(): SavedWellcadFields {
  return {
    drillHoleId: "IZO_458_056_43_A_", sourceWellId: "IZO_458_056_43_A",
    sourceFileName: "example.WCL", importedAtUtc: "2026-11-13T00:00:00Z",
    inputReportUpdated: false,
    fields: {
      topScreenRealisedM: 138.77, bottomScreenRealisedM: 144.42,
      finalDepthM: 152.5, cementPlugTopM: 0,
    },
  };
}

test("fills only imported depths when a new Input Report draft is created", () => {
  const result = mergeSavedWellcadIntoDraft(draft(), imported());
  assert.equal(result.topScreenRealisedM, 138.77);
  assert.equal(result.bottomScreenRealisedM, 144.42);
  assert.equal(result.finalDepthM, 152.5);
  assert.equal(result.cementPlugTopM, 0);
  assert.equal(result.clayPlugTopM, null);
  assert.deepEqual(result.developments, []);
});

test("does not overwrite values manually entered before saved data loads", () => {
  const original = draft();
  original.topScreenRealisedM = 140;
  original.developments = [{ id:"a", inputReportId:"", sequence:1, date:null,
    startTime:null, endTime:null, developmentType:"", pressureBar:null,
    columnDepthM:null, flowRateM3h:null, waterQuality:"", ecMsCm:null,
    ph:null, temperatureC:null, decenterM:null }];
  const result = mergeSavedWellcadIntoDraft(original, imported());
  assert.equal(result.topScreenRealisedM, 140);
  assert.equal(result.finalDepthM, 152.5);
  assert.equal(result.developments, original.developments);
  assert.equal(original.finalDepthM, null);
});

test("never merges measurements from another drillhole", () => {
  const original = draft("OTHER");
  assert.equal(mergeSavedWellcadIntoDraft(original, imported()), original);
});

test("ignores non-finite or missing imported depths", () => {
  const importedValues = imported();
  importedValues.fields.finalDepthM = Number.NaN;
  importedValues.fields.gravelTopM = Number.POSITIVE_INFINITY;
  const result = mergeSavedWellcadIntoDraft(draft(), importedValues);
  assert.equal(result.finalDepthM, null);
  assert.equal(result.gravelTopM, null);
});
