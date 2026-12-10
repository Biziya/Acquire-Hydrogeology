import { test } from "node:test";
import assert from "node:assert/strict";

import {
  buildAnnulusGeometry,
  buildFinalReportZones,
  casingVolumeInAnnulus,
  theoreticalVolumeLitres,
  theoreticalWeightKg,
  toCaliperReadings,
  type TheoreticalZoneInputs,
} from "./finalReportModel.ts";
import { zoneRange } from "./fillingZones.ts";

import type {
  CompletionPhase,
  Diameter,
  TubingSize,
} from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import type { DerivedLogCompletionEntry } from "#features/log-completion/types.ts";
import type { TubingInstructionModel } from "#features/tubing-instruction/types.ts";

/*
 * Characterization tests: every expected value below is what the Final
 * Report's model produced when it was lifted out of FinalReportPage. They
 * lock today's behaviour in, rather than asserting it is right.
 */

const DIAMETERS: Diameter[] = [
  { id: "d1", label: "12 1/4", value: "12 1/4", unit: "inch", type: "drilling" },
  { id: "d2", label: "216", value: "216", unit: "mm", type: "drilling" },
];

const TUBING_SIZES: TubingSize[] = [
  { id: "t1", nominalDn: 100, insideMm: 100, outsideMm: 113, sortOrder: 1 },
  { id: "t2", nominalDn: 150, insideMm: 150, outsideMm: 168, sortOrder: 2 },
];

const TUBING = {
  intervals: [
    { tubeTypeId: "1", length: 5, totalLength: 40 },
    { tubeTypeId: "2", length: 0.5, totalLength: 60.5 },
  ],
} as unknown as Pick<TubingInstructionModel, "intervals">;

const GENERAL_INFO = {
  reamingDiameterId: "d1",
  diameterId: "d2",
  nominalDiameterUpperCasing: 150,
  nominalDiameterLowerCasing: 100,
  isCrossoverReducer: true,
  reamingDepthInstruction: 120,
} as GeneralInfo;

const GEOMETRY = buildAnnulusGeometry({
  diameters: DIAMETERS,
  tubingSizes: TUBING_SIZES,
  generalInfo: GENERAL_INFO,
  activeTubingInstruction: TUBING,
});

const BOUNDARIES = {
  cementPlugTop: 30,
  clayTop: 50,
  gravelTop: 60,
  screenTop: 80,
  screenBottom: 110,
};

const INPUTS: TheoreticalZoneInputs = {
  boundaries: BOUNDARIES,
  annulusGeometry: GEOMETRY,
  activeTubingInstruction: { tubingBottomDepth: 115 },
  generalInfo: { reamingDepthInstruction: 120 },
  hole: { maxDepth: 130 },
};

const CALIPER_ROWS = [
  { depth: 0, cumulativeVolume: 5000 },
  { depth: null, cumulativeVolume: 1 },
  { depth: 20, cumulativeVolume: 4200 },
  { depth: 40, cumulativeVolume: 3400 },
  { depth: 55, cumulativeVolume: null },
  { depth: 60, cumulativeVolume: 2500 },
  { depth: 100, cumulativeVolume: 900 },
  { depth: 120, cumulativeVolume: 0 },
];

test("annulus geometry with a crossover joint in the string", () => {
  assert.deepEqual(GEOMETRY, {
    holeLitresPerMetre: 76.03779108206825,
    upperCasingLitresPerMetre: 22.167077763729583,
    lowerCasingLitresPerMetre: 10.028749148422017,
    crossoverDepthM: 60.5,
  });
});

test("annulus geometry falls back to the drilling diameter and the 1000 sentinel", () => {
  assert.deepEqual(
    buildAnnulusGeometry({
      diameters: DIAMETERS,
      tubingSizes: TUBING_SIZES,
      generalInfo: {
        ...GENERAL_INFO,
        isCrossoverReducer: false,
        reamingDiameterId: undefined,
      },
      activeTubingInstruction: null,
    }),
    {
      holeLitresPerMetre: 36.64353671147134,
      upperCasingLitresPerMetre: 22.167077763729583,
      lowerCasingLitresPerMetre: 10.028749148422017,
      crossoverDepthM: 1000,
    },
  );
});

test("annulus geometry with a crossover flagged but no joint, and no lower casing", () => {
  assert.deepEqual(
    buildAnnulusGeometry({
      diameters: DIAMETERS,
      tubingSizes: TUBING_SIZES,
      generalInfo: { ...GENERAL_INFO, nominalDiameterLowerCasing: undefined },
      activeTubingInstruction: { intervals: [] },
    }),
    {
      holeLitresPerMetre: 76.03779108206825,
      upperCasingLitresPerMetre: 22.167077763729583,
      lowerCasingLitresPerMetre: 22.167077763729583,
      crossoverDepthM: 1000,
    },
  );
});

test("annulus geometry is null when the upper casing has no outside diameter", () => {
  assert.equal(
    buildAnnulusGeometry({
      diameters: DIAMETERS,
      tubingSizes: TUBING_SIZES,
      generalInfo: { ...GENERAL_INFO, nominalDiameterUpperCasing: 999 },
      activeTubingInstruction: null,
    }),
    null,
  );
});

test("zone ranges", () => {
  assert.deepEqual(zoneRange("headCement", BOUNDARIES), { top: 0, bottom: 5 });
  assert.deepEqual(zoneRange("gelCement", BOUNDARIES), { top: 5, bottom: 30 });
  assert.deepEqual(zoneRange("cementPlug", BOUNDARIES), { top: 30, bottom: 50 });
  assert.deepEqual(zoneRange("clay", BOUNDARIES), { top: 50, bottom: 60 });
  assert.deepEqual(zoneRange("gravel", BOUNDARIES), { top: 60, bottom: 110 });
  assert.deepEqual(zoneRange("x", BOUNDARIES), { top: null, bottom: null });
});

test("theoretical volumes and weights per zone", () => {
  const expected: Record<string, [number | null, number | null]> = {
    headCement: [269.3535665916933, 316.75979431183134],
    gelCement: [1346.7678329584667, 606.04552483131],
    cementPlug: [1077.4142663667733, 1267.0391772473254],
    clay: [538.7071331833866, 673.3839164792333],
    gravel: [4004.61709745323, 5561.968190907264],
    x: [null, null],
  };

  for (const [key, [volume, weight]] of Object.entries(expected)) {
    assert.equal(theoreticalVolumeLitres(key, INPUTS), volume, key);
    assert.equal(theoreticalWeightKg(key, INPUTS), weight, key);
  }
});

test("gravel without a shoe, gravel to the collar depth, and no geometry", () => {
  assert.equal(
    theoreticalVolumeLitres("gravel", {
      ...INPUTS,
      activeTubingInstruction: null,
    }),
    3294.382932374658,
  );
  assert.equal(
    theoreticalVolumeLitres("gravel", { ...INPUTS, generalInfo: null }),
    4764.995008273912,
  );
  assert.equal(
    theoreticalVolumeLitres("clay", { ...INPUTS, annulusGeometry: null }),
    null,
  );
});

test("caliper readings drop rows with no depth", () => {
  assert.deepEqual(toCaliperReadings(CALIPER_ROWS), [
    { depth: 0, cumulativeVolume: 5000 },
    { depth: 20, cumulativeVolume: 4200 },
    { depth: 40, cumulativeVolume: 3400 },
    { depth: 55, cumulativeVolume: null },
    { depth: 60, cumulativeVolume: 2500 },
    { depth: 100, cumulativeVolume: 900 },
    { depth: 120, cumulativeVolume: 0 },
  ]);
});

test("casing volume across and below the crossover", () => {
  assert.equal(casingVolumeInAnnulus(GEOMETRY, 0, 50), 1108.3538881864793);
  assert.equal(casingVolumeInAnnulus(GEOMETRY, 50, 80), 428.31492491339);
  assert.equal(casingVolumeInAnnulus(null, 0, 50), 0);
});

test("final report zones", () => {
  const phases = [
    { id: "p1", name: "Head Cement", category: "Filling", kgPerBag: 50, sortOrder: 1 },
    { id: "p2", name: "Gel Cement", category: "Filling", kgPerBag: 50, sortOrder: 2 },
    { id: "p3", name: "Cement", category: "Filling", kgPerBag: 50, sortOrder: 3 },
    { id: "p4", name: "Clay Plug", category: "Filling", kgPerBag: 25, sortOrder: 4 },
    { id: "p5", name: "Gravel", category: "Filling", kgPerBag: 1000, sortOrder: 5 },
  ] as CompletionPhase[];

  const entries = [
    { phaseId: "p1", weightKg: 200 },
    { phaseId: "p1", weightKg: 100 },
    { phaseId: "p2", weightKg: 900 },
    { phaseId: "p4", weightKg: 1500 },
    { phaseId: "p5", weightKg: 4000 },
    { phaseId: "p5", weightKg: null },
  ] as DerivedLogCompletionEntry[];

  const zones = buildFinalReportZones({
    completionPhases: phases,
    derivedEntries: entries,
    caliperReadings: toCaliperReadings(CALIPER_ROWS),
    casingVolumeIn: (top, bottom) => casingVolumeInAnnulus(GEOMETRY, top, bottom),
    theoretical: INPUTS,
  });

  assert.deepEqual(zones, [
    {
      key: "headCement",
      marker: "- 5 -",
      labelMn: "Цемент",
      labelEn: "Cement d1.8",
      phaseName: "Head Cement",
      densityKgPerM3: 1176,
      markerFill: "#D0CECE",
      rowFill: "#F2F2F2",
      realisedWeightKg: 300,
      realisedVolumeLitres: 255.10204081632654,
      caliperVolumeLitres: null,
      bulkDensity: null,
      theoreticalVolumeLitres: 269.3535665916933,
      theoreticalWeightKg: 316.75979431183134,
      topM: 0,
      bottomM: 5,
      thicknessM: 5,
    },
    {
      key: "gelCement",
      marker: "- 4 -",
      labelMn: "Шингэн цемент",
      labelEn: "Gel cement d1.5",
      phaseName: "Gel Cement",
      densityKgPerM3: 450,
      markerFill: "#5B9BD5",
      rowFill: "#DEEBF7",
      realisedWeightKg: 900,
      realisedVolumeLitres: 2000,
      caliperVolumeLitres: 245.82305590676037,
      bulkDensity: 8.135933355082004,
      theoreticalVolumeLitres: 1346.7678329584667,
      theoreticalWeightKg: 606.04552483131,
      topM: 5,
      bottomM: 30,
      thicknessM: 25,
    },
    {
      key: "cementPlug",
      marker: "- 3 -",
      labelMn: "Цемент",
      labelEn: "Cement d1.8",
      phaseName: "Cement",
      densityKgPerM3: 1176,
      markerFill: "#D0CECE",
      rowFill: "#F2F2F2",
      realisedWeightKg: 0,
      realisedVolumeLitres: 0,
      caliperVolumeLitres: 356.65844472540834,
      bulkDensity: 0,
      theoreticalVolumeLitres: 1077.4142663667733,
      theoreticalWeightKg: 1267.0391772473254,
      topM: 30,
      bottomM: 50,
      thicknessM: 20,
    },
    {
      key: "clay",
      marker: "- 2 -",
      labelMn: "Шавар",
      labelEn: "Clay",
      phaseName: "Clay Plug",
      densityKgPerM3: 1250,
      markerFill: "#70AD47",
      rowFill: "#E6F2DE",
      realisedWeightKg: 1500,
      realisedVolumeLitres: 1200,
      caliperVolumeLitres: 678.3292223627042,
      bulkDensity: 1.7690524902056441,
      theoreticalVolumeLitres: 538.7071331833866,
      theoreticalWeightKg: 673.3839164792333,
      topM: 50,
      bottomM: 60,
      thicknessM: 10,
    },
    {
      key: "gravel",
      marker: "- 1 -",
      labelMn: "Хайрга",
      labelEn: "Gravel",
      phaseName: "Gravel",
      densityKgPerM3: 1388.888888888889,
      markerFill: "#ED7D31",
      rowFill: "#FAEBDE",
      realisedWeightKg: 4000,
      realisedVolumeLitres: 2880,
      caliperVolumeLitres: 1092.4933782712453,
      bulkDensity: 2.636171584451426,
      theoreticalVolumeLitres: 4004.61709745323,
      theoreticalWeightKg: 5561.968190907264,
      topM: 60,
      bottomM: 110,
      thicknessM: 50,
    },
  ]);
});
