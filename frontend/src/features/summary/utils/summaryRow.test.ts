import { test } from "node:test";
import assert from "node:assert/strict";

import { buildSummaryRow, daysBetween } from "./summaryRow.ts";
import { caliperVolumeLitres } from "./caliperVolume.ts";
import { fillingThickness } from "./fillingZones.ts";
import type { SummaryReference, SummarySources } from "./summaryRowTypes.ts";

/* ------------------------------------------------------------------ */
/* Fixtures                                                            */
/* ------------------------------------------------------------------ */

const phases = [
  {
    id: "PHASE_GRAVEL",
    name: "Gravel",
    category: "Filling" as const,
    kgPerBag: 25,
    sortOrder: 50,
  },
  {
    id: "PHASE_CUREGRV",
    name: "Standby - Gravel curing",
    category: "Curing" as const,
    kgPerBag: null,
    sortOrder: 70,
  },
  {
    id: "PHASE_CLAY",
    name: "Clay Plug",
    category: "Filling" as const,
    kgPerBag: 50,
    sortOrder: 90,
  },
  {
    id: "PHASE_SWELL",
    name: "Standby - Clay Plug curing",
    category: "Curing" as const,
    kgPerBag: null,
    sortOrder: 100,
  },
  {
    id: "PHASE_CIRC",
    name: "Water Circulation",
    category: "Operation" as const,
    kgPerBag: null,
    sortOrder: 30,
  },
  {
    id: "PHASE_CASRIH",
    name: "Casing Run In Hole",
    category: "Operation" as const,
    kgPerBag: null,
    sortOrder: 20,
  },
  {
    id: "PHASE_RODRIH",
    name: "Injection Rods Run In Hole",
    category: "Operation" as const,
    kgPerBag: null,
    sortOrder: 40,
  },
  {
    id: "PHASE_RODPOOH",
    name: "Injection Rod Pull Out Of Hole",
    category: "Operation" as const,
    kgPerBag: null,
    sortOrder: 60,
  },
];

const reference: SummaryReference = {
  rigs: [{ id: "RIG1", name: "P9000_O8" }],
  subcontractors: [{ id: "SC1", name: "Ordgeo" }],
  screenMaterials: [{ id: "SM1", name: "PVC" }],
  gravelSizes: [{ id: "GS1", name: "1-2" }],
  clayPlugTypes: [{ id: "CP1", name: "51/10" }],
  completionPhases: phases,
  suppliers: [{ id: "SUP1", name: "Stuwa" }],
  diameters: [],
  tubingSizes: [],
};

function entry(
  id: string,
  phaseId: string | null,
  fromDateTime: string | null,
  weightKg: number | null = null,
) {
  return {
    id,
    logCompletionId: "L1",
    sequence: Number(id),
    fromDateTime,
    depthBottom: null,
    depthTop: null,
    phaseId,
    bags: null,
    weightKg,
    comment: "",
  };
}

/** The hole as the view reports it, with a MaxDepth of `maxDepth`. */
function holeWithDepth(maxDepth: number | null) {
  return {
    holeId: "IZO_456_064_47_B",
    projectId: "IZO_456",
    holePurpose: "Technology",
    subPurpose: "Injector",
    maxDepth,
  };
}

function sources(overrides: Partial<SummarySources> = {}): SummarySources {
  return {
    project: { projectId: "IZO_456" },
    // As the acQuire's collar view view reports it: the type is free text on
    // the hole itself, and there is no hole name.
    hole: {
      holeId: "IZO_456_064_47_B",
      projectId: "IZO_456",
      holePurpose: "Technology",
      subPurpose: "Injector",
      // The view's MaxDepth. Absent by default: plenty of holes in
      // acQuire have none, and that must not read as 0 m.
      maxDepth: null,
    },
    generalInfo: null,
    tubing: null,
    completion: null,
    inputReport: null,
    logCompletion: null,
    caliper: null,
    ...overrides,
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

test("duration in days spans the drilling window", () => {
  // 2026-05-22 16:40 to 2026-05-24 12:10 is the workbook's 1.8125 d.
  const days = daysBetween("2026-05-22T16:40:00", "2026-05-24T12:10:00");

  assert.ok(days !== null);
  assert.ok(Math.abs(days - 1.8125) < 1e-9);
});

test("duration is blank unless both ends are known", () => {
  assert.equal(daysBetween("2026-05-22T16:40:00", null), null);
  assert.equal(daysBetween(null, "2026-05-24T12:10:00"), null);
  assert.equal(daysBetween("not a date", "2026-05-24T12:10:00"), null);
});

test("caliper volume sums one cylinder per step", () => {
  const log = {
    id: "C1",
    drillHoleId: "H1",
    fileName: null,
    wellName: null,
    company: null,
    field: null,
    lasDate: null,
    caliperCurve: null,
    nullValue: null,
    bitDiameterMm: 216,
    finalDepthM: 2,
    casingVolumeL: null,
    importedDate: null,
    readings: [
      {
        id: "r0",
        caliperLogId: "C1",
        depth: 0,
        caliper: 200,
        importedCaliper: null,
        isFilled: false,
        isEdited: false,
        isSeed: true,
      },
      {
        id: "r1",
        caliperLogId: "C1",
        depth: 1,
        caliper: 200,
        importedCaliper: null,
        isFilled: false,
        isEdited: false,
        isSeed: false,
      },
      {
        id: "r2",
        caliperLogId: "C1",
        depth: 2,
        caliper: 200,
        importedCaliper: null,
        isFilled: false,
        isEdited: false,
        isSeed: false,
      },
    ],
  };

  // Two 1 m steps of a 200 mm hole: 2 * pi * 0.1^2 * 1000 litres.
  const expected = 2 * Math.PI * 0.1 ** 2 * 1000;

  const actual = caliperVolumeLitres(log);

  assert.ok(actual !== null);
  assert.ok(Math.abs(actual - expected) < 1e-6);
});

test("a hole with no caliper import reports no measured volume", () => {
  assert.equal(caliperVolumeLitres(null), null);
});

test("thickness totals every zone of one material", () => {
  const completion = {
    id: "CI1",
    drillHoleId: "H1",
    groundLevelDepth: 0,
    tubingBottomDepth: 160,
    fillingMaterials: [
      {
        id: "m1",
        materialType: "gravel" as const,
        fromDepth: 140,
        toDepth: 160,
        nameMn: "",
        nameEn: "",
      },
      {
        id: "m2",
        materialType: "gravel" as const,
        fromDepth: 120,
        toDepth: 130,
        nameMn: "",
        nameEn: "",
      },
      {
        id: "m3",
        materialType: "clay" as const,
        fromDepth: 110,
        toDepth: 120,
        nameMn: "",
        nameEn: "",
      },
    ],
  };

  assert.equal(fillingThickness(completion, "gravel"), 30);
  assert.equal(fillingThickness(completion, "clay"), 10);
});

test("a material with no zones reports blank, not zero", () => {
  const completion = {
    id: "CI1",
    drillHoleId: "H1",
    groundLevelDepth: 0,
    tubingBottomDepth: 160,
    fillingMaterials: [],
  };

  assert.equal(fillingThickness(completion, "gravel"), null);
});

/* ------------------------------------------------------------------ */
/* The row                                                             */
/* ------------------------------------------------------------------ */

test("a hole with nothing recorded still carries its identity", () => {
  const row = buildSummaryRow(sources(), reference, 1);

  assert.equal(row.sequence, 1);
  assert.equal(row.wellId, "IZO_456_064_47_B");
  assert.equal(row.projectId, "IZO_456");
  assert.equal(row.type, "Technology");
  assert.equal(row.purpose, "Injector");

  // Everything else is absent rather than zero.
  assert.equal(row.finalDepthM, null);
  assert.equal(row.casingDepthM, null);
  assert.equal(row.gravel.usedKg, null);
  assert.equal(row.present.generalInfo, false);
});

test("ids are resolved to names through the reference lists", () => {
  const row = buildSummaryRow(
    sources({
      generalInfo: {
        id: "G1",
        projectId: "IZO_456",
        drillHoleId: "H1",
        rigId: "RIG1",
        subContractorId: "SC1",
        gravelSizeId: "GS1",
        clayPlugType: "CP1",
        screenMaterialId: "SM1",
        screenSlot: 0.5,
        isCoring: true,
      },
      hole: {
        holeId: "IZO_456_064_47_B",
        projectId: "IZO_456",
        holePurpose: "Technology",
        subPurpose: "Injector",
        maxDepth: 156,
      },
    }),
    reference,
    3,
  );

  assert.equal(row.rig, "P9000_O8");
  assert.equal(row.driller, "Ordgeo");
  assert.equal(row.gravel.type, "1-2");
  assert.equal(row.clayPlug.type, "51/10");
  assert.equal(row.projectDepthM, 156);
  assert.equal(row.hasCore, true);
});

test("an id with no matching reference row reports blank, not the id", () => {
  const row = buildSummaryRow(
    sources({
      generalInfo: {
        id: "G1",
        projectId: "IZO_456",
        drillHoleId: "H1",
        rigId: "RIG-DELETED",
      },
    }),
    reference,
    1,
  );

  assert.equal(row.rig, null);
});

test("filling weight and time come from the completion log", () => {
  const row = buildSummaryRow(
    sources({
      logCompletion: {
        id: "L1",
        drillHoleId: "H1",
        startDateTime: "2026-06-01T08:00:00",
        rods: [],
        entries: [
          entry("1", "PHASE_GRAVEL", "2026-06-01T08:00:00", 400),
          entry("2", "PHASE_GRAVEL", "2026-06-01T09:00:00", 325),
          entry("3", "PHASE_CUREGRV", "2026-06-01T10:00:00"),
          entry("4", "PHASE_CLAY", "2026-06-01T12:00:00", 125),
          entry("5", null, "2026-06-01T12:30:00"),
        ],
      },
    }),
    reference,
    1,
  );

  assert.equal(row.gravel.usedKg, 725);
  // Two gravel rows, each ending when the next begins: 1 h + 1 h.
  assert.equal(row.gravel.timeH, 2);
  assert.equal(row.clayPlug.usedKg, 125);

  /*
   * The workbook gives gravel no curing column, so the standby that
   * follows it is not reported here even though the phase is logged.
   */
  assert.equal(row.gravel.curingH, null);
});

test("a phase that was never logged stays blank rather than totalling zero", () => {
  const row = buildSummaryRow(
    sources({
      logCompletion: {
        id: "L1",
        drillHoleId: "H1",
        startDateTime: null,
        rods: [],
        entries: [entry("1", "PHASE_CLAY", "2026-06-01T08:00:00", 125)],
      },
    }),
    reference,
    1,
  );

  assert.equal(row.gravel.usedKg, null);
  assert.equal(row.gravel.timeH, null);
  assert.equal(row.clayPlug.usedKg, 125);
});

test("injection rod time adds the run in and the pull out", () => {
  const row = buildSummaryRow(
    sources({
      logCompletion: {
        id: "L1",
        drillHoleId: "H1",
        startDateTime: null,
        rods: [],
        entries: [
          entry("1", "PHASE_RODRIH", "2026-06-01T08:00:00"),
          entry("2", "PHASE_RODPOOH", "2026-06-01T09:00:00"),
          entry("3", null, "2026-06-01T11:00:00"),
        ],
      },
    }),
    reference,
    1,
  );

  // 1 h running in plus 2 h pulling out.
  assert.equal(row.injectionRodsTimeH, 3);
});

test("the screen is written as one string from whatever is known", () => {
  const row = buildSummaryRow(
    sources({
      generalInfo: {
        id: "G1",
        projectId: "P",
        drillHoleId: "H1",
        screenMaterialId: "SM1",
        screenSlot: 0.5,
      },
      tubing: {
        id: "T1",
        drillHoleId: "H1",
        description: "",
        diameterDn: 80,
        diameterOd: 90,
        temperatureControl: null,
        screenMaterial: null,
        centralizerCount: null,
        groundLevelDepth: 0,
        tubingTopDepth: 0,
        tubingBottomDepth: 165,
        screenTopDepth: 147.77,
        screenBottomDepth: 159.17,
        gravelTopDepth: null,
        gravelBottomDepth: null,
        totalDepth: 166,
        waterLevelDepth: null,
        createdDate: "",
        intervals: [],
      },
    }),
    reference,
    1,
  );

  assert.equal(row.screenType, "PVC DN80 0.5mm");
  assert.equal(row.settler, "147.77-159.17");
  assert.equal(row.casingDepthM, 165);
  assert.equal(row.casingDn, 80);
});

test("the screen reads blank when nothing about it is known", () => {
  const row = buildSummaryRow(sources(), reference, 1);

  assert.equal(row.screenType, null);
  assert.equal(row.settler, null);
});

test("hole volume excess compares the caliper against the theoretical", () => {
  const row = buildSummaryRow(
    sources({
      caliper: {
        id: "C1",
        drillHoleId: "H1",
        fileName: null,
        wellName: null,
        company: null,
        field: null,
        lasDate: null,
        caliperCurve: null,
        nullValue: null,
        // A 200 mm bit over 2 m is exactly the volume the readings give,
        // so a hole drilled perfectly to gauge reports no excess.
        bitDiameterMm: 200,
        finalDepthM: 2,
        casingVolumeL: null,
        importedDate: null,
        readings: [
          {
            id: "r0",
            caliperLogId: "C1",
            depth: 0,
            caliper: 200,
            importedCaliper: null,
            isFilled: false,
            isEdited: false,
            isSeed: true,
          },
          {
            id: "r1",
            caliperLogId: "C1",
            depth: 2,
            caliper: 200,
            importedCaliper: null,
            isFilled: false,
            isEdited: false,
            isSeed: false,
          },
        ],
      },
    }),
    reference,
    1,
  );

  assert.ok(row.holeVolumeExcess !== null);
  assert.ok(Math.abs(row.holeVolumeExcess) < 1e-9);
});

test("development readings come from the first run, duration from all of them", () => {
  const row = buildSummaryRow(
    sources({
      inputReport: {
        id: "I1",
        drillHoleId: "H1",
        cementPlugTopM: null,
        clayPlugTopM: null,
        gravelTopM: null,
        topScreenRealisedM: null,
        bottomScreenRealisedM: null,
        drillingStartDateTime: "2026-05-22T16:40:00",
        drillingEndDateTime: "2026-05-24T12:10:00",
        finalDepthM: 165,
        cementPlugDensity: null,
        gelCementDensity: null,
        headCementDensity: null,
        circulationVolumeM3: null,
        waterQualityAfterCirculation: "",
        refusalOrPenaltyCriteria: false,
        penaltyLateDailyReport: false,
        refusalPoorSetting: false,
        supplyOfCementTon: null,
        acceptanceDate: null,
        deviationScreenM: null,
        developments: [
          {
            id: "d1",
            inputReportId: "I1",
            sequence: 1,
            date: "2026-06-10",
            startTime: "08:00:00",
            endTime: "10:00:00",
            developmentType: "Airlift",
            pressureBar: 10,
            columnDepthM: 120,
            flowRateM3h: 20,
            waterQuality: "Pure",
            ecMsCm: 3.46,
            ph: 7.82,
            decenterM: 156,
          },
          {
            id: "d2",
            inputReportId: "I1",
            sequence: 2,
            date: "2026-06-11",
            startTime: "09:00:00",
            endTime: "10:30:00",
            developmentType: "Airlift",
            pressureBar: 9,
            columnDepthM: 118,
            flowRateM3h: 18,
            waterQuality: "Pure",
            ecMsCm: null,
            ph: null,
            decenterM: null,
          },
        ],
        additionalWork: [],
      },
    }),
    reference,
    1,
  );

  assert.equal(row.finalDepthM, 165);
  assert.ok(Math.abs((row.durationDays ?? 0) - 1.8125) < 1e-9);

  assert.equal(row.developmentDate, "2026-06-10");
  assert.equal(row.pressureBar, 10);
  assert.equal(row.ph, 7.82);

  // 2 h on the first run plus 1.5 h on the second.
  assert.equal(row.developmentDurationH, 3.5);
});

test("which sheets exist is reported per hole", () => {
  const row = buildSummaryRow(
    sources({
      generalInfo: { id: "G1", projectId: "P", drillHoleId: "H1" },
    }),
    reference,
    1,
  );

  assert.deepEqual(row.present, {
    generalInfo: true,
    tubing: false,
    completion: false,
    inputReport: false,
    logCompletion: false,
    caliper: false,
  });
});

/* ------------------------------------------------------------------ */
/* Columns added to cover the rest of the workbook                     */
/* ------------------------------------------------------------------ */

const geometryReference: SummaryReference = {
  ...reference,
  // A 216 mm hole with DN100 casing, OD 113.
  diameters: [{ id: "D216", value: "216", unit: "mm" }],
  tubingSizes: [{ nominalDn: 100, outsideMm: 113 }],
};

function tubing(overrides: Record<string, unknown> = {}) {
  return {
    id: "T1",
    drillHoleId: "H1",
    description: "",
    diameterDn: 100,
    diameterOd: 113,
    temperatureControl: null,
    screenMaterial: null,
    centralizerCount: null,
    groundLevelDepth: 0,
    tubingTopDepth: 0,
    tubingBottomDepth: 160,
    screenTopDepth: 110,
    screenBottomDepth: 160,
    gravelTopDepth: null,
    gravelBottomDepth: null,
    totalDepth: 166,
    waterLevelDepth: null,
    createdDate: "",
    intervals: [],
    ...overrides,
  } as never;
}

test("final deviation is the screen wander over the hole's depth", () => {
  const row = buildSummaryRow(
    sources({
      inputReport: {
        id: "I1",
        drillHoleId: "H1",
        cementPlugTopM: null,
        clayPlugTopM: null,
        gravelTopM: null,
        topScreenRealisedM: null,
        bottomScreenRealisedM: null,
        drillingStartDateTime: null,
        drillingEndDateTime: null,
        finalDepthM: 165,
        cementPlugDensity: null,
        gelCementDensity: null,
        headCementDensity: null,
        circulationVolumeM3: null,
        waterQualityAfterCirculation: "",
        refusalOrPenaltyCriteria: false,
        penaltyLateDailyReport: false,
        refusalPoorSetting: false,
        supplyOfCementTon: null,
        acceptanceDate: null,
        deviationScreenM: 1.716,
        developments: [],
        additionalWork: [],
      },
    }),
    reference,
    1,
  );

  // 1.716 m over 165 m is the workbook's 0.0104.
  assert.ok(row.finalDeviation !== null);
  assert.ok(Math.abs(row.finalDeviation - 0.0104) < 1e-9);
});

test("core recovery is blank because nothing records it yet", () => {
  assert.equal(buildSummaryRow(sources(), reference, 1).coreRecovery, null);
});

test("logging phase 4 is blank because nothing records it yet", () => {
  const row = buildSummaryRow(sources(), reference, 1);

  assert.equal(row.loggingPhase4Date, null);
  assert.equal(row.loggingPhase4Spr, null);
  assert.equal(row.loggingPhase4Dll3, null);
});

test("the casing type names the supplier the casing came from", () => {
  const row = buildSummaryRow(
    sources({
      generalInfo: {
        id: "G1",
        projectId: "P",
        drillHoleId: "H1",
        upperCasingSupplierId: "SUP1",
      },
    }),
    reference,
    1,
  );

  assert.equal(row.casingType, "Stuwa");
});

test("the crossover depth is the head of the crossover joint", () => {
  const row = buildSummaryRow(
    sources({
      tubing: tubing({
        intervals: [
          {
            id: "a",
            drillHoleId: "H1",
            sequence: 1,
            length: 50,
            diameter: 113,
            totalLength: 160,
            tubeTypeId: "SCR",
            hasCentralizer: false,
          },
          // The crossover's foot is at 110 m and it is 6 m long.
          {
            id: "b",
            drillHoleId: "H1",
            sequence: 2,
            length: 6,
            diameter: 140,
            totalLength: 110,
            tubeTypeId: "2",
            hasCentralizer: false,
          },
        ],
      }),
    }),
    reference,
    1,
  );

  assert.equal(row.crossoverTopM, 104);
});

test("a string with no crossover reports no crossover depth", () => {
  const row = buildSummaryRow(
    sources({ tubing: tubing({ intervals: [] }) }),
    reference,
    1,
  );

  assert.equal(row.crossoverTopM, null);
});

test("the gravel pack reports its rise above the top of the screen", () => {
  const row = buildSummaryRow(
    sources({
      inputReport: {
        id: "I1",
        drillHoleId: "H1",
        cementPlugTopM: null,
        clayPlugTopM: null,
        gravelTopM: 104.13,
        topScreenRealisedM: 110,
        bottomScreenRealisedM: 160,
        drillingStartDateTime: null,
        drillingEndDateTime: null,
        finalDepthM: 165,
        cementPlugDensity: null,
        gelCementDensity: null,
        headCementDensity: null,
        circulationVolumeM3: null,
        waterQualityAfterCirculation: "",
        refusalOrPenaltyCriteria: false,
        penaltyLateDailyReport: false,
        refusalPoorSetting: false,
        supplyOfCementTon: null,
        acceptanceDate: null,
        deviationScreenM: null,
        developments: [],
        additionalWork: [],
      },
    }),
    reference,
    1,
  );

  assert.ok(row.gravel.thicknessM !== null);
  assert.ok(Math.abs(row.gravel.thicknessM - 5.87) < 1e-9);
});

test("the cements carry the density they were mixed at", () => {
  const row = buildSummaryRow(
    sources({
      inputReport: {
        id: "I1",
        drillHoleId: "H1",
        cementPlugTopM: null,
        clayPlugTopM: null,
        gravelTopM: null,
        topScreenRealisedM: null,
        bottomScreenRealisedM: null,
        drillingStartDateTime: null,
        drillingEndDateTime: null,
        finalDepthM: null,
        cementPlugDensity: 1.8,
        gelCementDensity: 1.5,
        headCementDensity: 1.8,
        circulationVolumeM3: null,
        waterQualityAfterCirculation: "",
        refusalOrPenaltyCriteria: false,
        penaltyLateDailyReport: false,
        refusalPoorSetting: false,
        supplyOfCementTon: null,
        acceptanceDate: null,
        deviationScreenM: null,
        developments: [],
        additionalWork: [],
      },
    }),
    reference,
    1,
  );

  assert.equal(row.cementPlug.density, 1.8);
  assert.equal(row.gelCement.density, 1.5);
  assert.equal(row.headCement.density, 1.8);

  // Gravel and clay are not mixed, so they carry no density.
  assert.equal(row.gravel.density, null);
  assert.equal(row.clayPlug.density, null);
});

test("circulation reports its own time, volume and water quality", () => {
  const row = buildSummaryRow(
    sources({
      inputReport: {
        id: "I1",
        drillHoleId: "H1",
        cementPlugTopM: null,
        clayPlugTopM: null,
        gravelTopM: null,
        topScreenRealisedM: null,
        bottomScreenRealisedM: null,
        drillingStartDateTime: null,
        drillingEndDateTime: null,
        finalDepthM: null,
        cementPlugDensity: null,
        gelCementDensity: null,
        headCementDensity: null,
        circulationVolumeM3: 12,
        waterQualityAfterCirculation: "Clear",
        refusalOrPenaltyCriteria: false,
        penaltyLateDailyReport: false,
        refusalPoorSetting: false,
        supplyOfCementTon: null,
        acceptanceDate: null,
        deviationScreenM: null,
        developments: [],
        additionalWork: [],
      },
      logCompletion: {
        id: "L1",
        drillHoleId: "H1",
        startDateTime: null,
        rods: [],
        entries: [
          entry("1", "PHASE_CIRC", "2026-06-01T08:00:00"),
          entry("2", null, "2026-06-01T09:30:00"),
        ],
      },
      caliper: {
        id: "C1",
        drillHoleId: "H1",
        fileName: null,
        wellName: null,
        company: null,
        field: null,
        lasDate: null,
        caliperCurve: null,
        nullValue: null,
        bitDiameterMm: 200,
        finalDepthM: 2,
        casingVolumeL: null,
        importedDate: null,
        readings: [
          {
            id: "r0",
            caliperLogId: "C1",
            depth: 0,
            caliper: 200,
            importedCaliper: null,
            isFilled: false,
            isEdited: false,
            isSeed: true,
          },
          {
            id: "r1",
            caliperLogId: "C1",
            depth: 2,
            caliper: 200,
            importedCaliper: null,
            isFilled: false,
            isEdited: false,
            isSeed: false,
          },
        ],
      },
    }),
    reference,
    1,
  );

  assert.equal(row.circulationTimeH, 1.5);
  assert.equal(row.circulationVolumeM3, 12);
  assert.equal(row.circulationWaterQuality, "Clear");

  // The hole holds 2 * pi * 0.1^2 m3; 12 m3 is that many times over.
  const wellVolumeM3 = (2 * Math.PI * 0.1 ** 2 * 1000) / 1000;
  assert.ok(row.circulationWellVolumes !== null);
  assert.ok(Math.abs(row.circulationWellVolumes - 12 / wellVolumeM3) < 1e-9);
});

test("theoretical weights need the hole and casing diameters", () => {
  // Without a diameter there is no annulus, so no weight is invented.
  const withoutGeometry = buildSummaryRow(
    sources({
      generalInfo: { id: "G1", projectId: "P", drillHoleId: "H1" },
      tubing: tubing(),
    }),
    reference,
    1,
  );

  assert.equal(withoutGeometry.clayPlug.theoreticalKg, null);

  const withGeometry = buildSummaryRow(
    sources({
      generalInfo: {
        id: "G1",
        projectId: "P",
        drillHoleId: "H1",
        diameterId: "D216",
        nominalDiameterUpperCasing: 100,
      },
      hole: holeWithDepth(166),
      tubing: tubing(),
      completion: {
        id: "CI1",
        drillHoleId: "H1",
        groundLevelDepth: 0,
        tubingBottomDepth: 160,
        fillingMaterials: [
          {
            id: "m1",
            materialType: "clay",
            fromDepth: 100,
            toDepth: 110,
            nameMn: "",
            nameEn: "Clay",
          },
          {
            id: "m2",
            materialType: "gravel",
            fromDepth: 110,
            toDepth: 160,
            nameMn: "",
            nameEn: "Gravel",
          },
        ],
      },
    }),
    geometryReference,
    1,
  );

  /*
   * The clay runs 100 to 110 m in the annulus between a 216 mm hole
   * and 113 mm casing, at 1250 kg/m3.
   */
  const annulusLitres =
    10 *
    (Math.PI * (216 / 2000) ** 2 * 1000 - Math.PI * (113 / 2000) ** 2 * 1000);

  const expected = (annulusLitres * 1250) / 1000;

  assert.ok(withGeometry.clayPlug.theoreticalKg !== null);
  assert.ok(Math.abs(withGeometry.clayPlug.theoreticalKg - expected) < 1e-6);
});

test("caliper weights are blank without a caliper import", () => {
  const row = buildSummaryRow(
    sources({
      generalInfo: {
        id: "G1",
        projectId: "P",
        drillHoleId: "H1",
        diameterId: "D216",
        nominalDiameterUpperCasing: 100,
      },
      tubing: tubing(),
    }),
    geometryReference,
    1,
  );

  assert.equal(row.clayPlug.caliperKg, null);
  assert.equal(row.gravel.caliperKg, null);
});

test("the theoretical weights separate the cement plug from the gel cement", () => {
  /*
   * A real stack: a thin cement plug sitting on the clay, under a long
   * column of gel cement. The gel is by far the heavier of the two, and
   * used to be reported as blank while the cement plug claimed its
   * whole ninety metres.
   */
  const row = buildSummaryRow(
    sources({
      generalInfo: {
        id: "G1",
        projectId: "P",
        drillHoleId: "H1",
        diameterId: "D216",
        nominalDiameterUpperCasing: 100,
      },
      hole: holeWithDepth(166),
      tubing: tubing(),
      completion: {
        id: "CI1",
        drillHoleId: "H1",
        groundLevelDepth: 0,
        tubingBottomDepth: 160,
        fillingMaterials: [
          {
            id: "m1",
            materialType: "gravel",
            fromDepth: 104,
            toDepth: 160,
            nameMn: "",
            nameEn: "Gravel",
          },
          {
            id: "m2",
            materialType: "clay",
            fromDepth: 100,
            toDepth: 104,
            nameMn: "",
            nameEn: "Clay",
          },
          {
            id: "m3",
            materialType: "cement",
            fromDepth: 98,
            toDepth: 100,
            nameMn: "",
            nameEn: "Cement d1.8",
          },
          {
            id: "m4",
            materialType: "gelCement",
            fromDepth: 5,
            toDepth: 98,
            nameMn: "",
            nameEn: "Gel Cement d1.5",
          },
        ],
      },
    }),
    geometryReference,
    1,
  );

  assert.ok(row.cementPlug.theoreticalKg !== null);
  assert.ok(row.gelCement.theoreticalKg !== null);

  // The cement plug is 2 m; the gel cement is 93 m.
  assert.ok(row.cementPlug.thicknessM !== null);
  assert.ok(Math.abs(row.cementPlug.thicknessM - 2) < 1e-9);
  assert.ok(Math.abs((row.gelCement.thicknessM ?? 0) - 93) < 1e-9);

  assert.ok(row.gelCement.theoreticalKg > row.cementPlug.theoreticalKg);
});

test("the gravel's theoretical weight needs no completion run", () => {
  /*
   * The screen comes off the tubing instruction when nothing has been
   * logged, so a well still being drilled reports its gravel.
   */
  const row = buildSummaryRow(
    sources({
      generalInfo: {
        id: "G1",
        projectId: "P",
        drillHoleId: "H1",
        diameterId: "D216",
        nominalDiameterUpperCasing: 100,
      },
      hole: holeWithDepth(166),
      tubing: tubing(),
      completion: {
        id: "CI1",
        drillHoleId: "H1",
        groundLevelDepth: 0,
        tubingBottomDepth: 160,
        fillingMaterials: [
          {
            id: "m1",
            materialType: "gravel",
            fromDepth: 104,
            toDepth: 160,
            nameMn: "",
            nameEn: "Gravel",
          },
        ],
      },
      inputReport: null,
    }),
    geometryReference,
    1,
  );

  assert.ok(row.gravel.theoreticalKg !== null);
  assert.ok(row.gravel.theoreticalKg > 0);
});

test("a zone with no thickness reports blank, not nought kilograms", () => {
  const row = buildSummaryRow(
    sources({
      generalInfo: {
        id: "G1",
        projectId: "P",
        drillHoleId: "H1",
        diameterId: "D216",
        nominalDiameterUpperCasing: 100,
      },
      tubing: tubing(),
      completion: {
        id: "CI1",
        drillHoleId: "H1",
        groundLevelDepth: 0,
        tubingBottomDepth: 160,
        // Cement starting at the head cement's own base leaves the gel
        // cement nothing to occupy.
        fillingMaterials: [
          {
            id: "m3",
            materialType: "cement",
            fromDepth: 5,
            toDepth: 100,
            nameMn: "",
            nameEn: "Cement d1.8",
          },
        ],
      },
    }),
    geometryReference,
    1,
  );

  assert.equal(row.gelCement.theoreticalKg, null);
});

test("a hole with no diameters chosen says so rather than reporting zero", () => {
  const withoutGeometry = buildSummaryRow(
    sources({ generalInfo: { id: "G1", projectId: "P", drillHoleId: "H1" } }),
    geometryReference,
    1,
  );

  assert.equal(withoutGeometry.hasAnnulusGeometry, false);
  assert.equal(withoutGeometry.headCement.theoreticalKg, null);

  const withGeometry = buildSummaryRow(
    sources({
      generalInfo: {
        id: "G1",
        projectId: "P",
        drillHoleId: "H1",
        diameterId: "D216",
        nominalDiameterUpperCasing: 100,
      },
    }),
    geometryReference,
    1,
  );

  assert.equal(withGeometry.hasAnnulusGeometry, true);
  // Head cement always spans 0 to 5 m, so it is the one zone that needs
  // no depths recorded anywhere.
  assert.ok(withGeometry.headCement.theoreticalKg !== null);
});

test("logging phase 4 comes from the input report", () => {
  const row = buildSummaryRow(
    sources({
      inputReport: {
        id: "I1",
        drillHoleId: "H1",
        cementPlugTopM: null,
        clayPlugTopM: null,
        gravelTopM: null,
        topScreenRealisedM: null,
        bottomScreenRealisedM: null,
        drillingStartDateTime: null,
        drillingEndDateTime: null,
        finalDepthM: null,
        cementPlugDensity: null,
        gelCementDensity: null,
        headCementDensity: null,
        circulationVolumeM3: null,
        waterQualityAfterCirculation: "",
        refusalOrPenaltyCriteria: false,
        penaltyLateDailyReport: false,
        refusalPoorSetting: false,
        supplyOfCementTon: null,
        acceptanceDate: null,
        deviationScreenM: null,
        loggingPhase4Date: "2026-10-14",
        loggingPhase4Spr: 128.4,
        loggingPhase4Dll3: 56.2,
        developments: [],
        additionalWork: [],
      },
    }),
    reference,
    1,
  );

  assert.equal(row.loggingPhase4Date, "2026-10-14");
  assert.equal(row.loggingPhase4Spr, 128.4);
  assert.equal(row.loggingPhase4Dll3, 56.2);
});

test("a hole with no phase 4 run yet reports blanks, not zeroes", () => {
  const row = buildSummaryRow(sources(), reference, 1);

  assert.equal(row.loggingPhase4Date, null);
  assert.equal(row.loggingPhase4Spr, null);
  assert.equal(row.loggingPhase4Dll3, null);
});

/* ------------------------------------------------------------------ */
/* The final depth comes from the view, not from the sheet             */
/* ------------------------------------------------------------------ */

test("Project Depth is the view's MaxDepth", () => {
  const row = buildSummaryRow(
    sources({ hole: holeWithDepth(165) }),
    reference,
    1,
  );

  assert.equal(row.projectDepthM, 165);
});

test("a hole the view has no depth for reports blank, not zero", () => {
  /*
   * acQuire does not have a MaxDepth for every collar. Reporting 0
   * would put a well with an unknown planned depth in the same column
   * as one planned to ground level.
   */
  const row = buildSummaryRow(
    sources({ hole: holeWithDepth(null) }),
    reference,
    1,
  );

  assert.equal(row.projectDepthM, null);
});

test("a view depth of zero is reported as zero, not folded to blank", () => {
  // 0 is a reading. Only null means "never recorded".
  const row = buildSummaryRow(
    sources({ hole: holeWithDepth(0) }),
    reference,
    1,
  );

  assert.equal(row.projectDepthM, 0);
});

test("Project Depth no longer reads the retired sheet column", () => {
  /*
   * finalDepthInstruction is being dropped from HG_GeneralInfo. A row
   * still carrying one must not be believed over the view.
   */
  const row = buildSummaryRow(
    sources({
      hole: holeWithDepth(null),
      generalInfo: {
        id: "G1",
        projectId: "P",
        drillHoleId: "H1",
        finalDepthInstruction: 999,
      } as unknown as SummarySources["generalInfo"],
    }),
    reference,
    1,
  );

  assert.equal(row.projectDepthM, null);
});

/* The gravel pack's bottom */

function gravelRow(
  maxDepth: number | null,
  reamingDepthInstruction?: number | null,
) {
  return buildSummaryRow(
    sources({
      hole: holeWithDepth(maxDepth),
      generalInfo: {
        id: "G1",
        projectId: "P",
        drillHoleId: "H1",
        diameterId: "D216",
        nominalDiameterUpperCasing: 100,
        reamingDepthInstruction: reamingDepthInstruction ?? undefined,
      },
      tubing: tubing(),
      completion: {
        id: "CI1",
        drillHoleId: "H1",
        groundLevelDepth: 0,
        tubingBottomDepth: 160,
        fillingMaterials: [
          {
            id: "m1",
            materialType: "gravel",
            fromDepth: 104,
            toDepth: 160,
            nameMn: "",
            nameEn: "Gravel",
          },
        ],
      },
    }),
    geometryReference,
    1,
  );
}

test("the gravel pack's bottom falls back to the view's depth", () => {
  const row = gravelRow(166);

  assert.ok(row.gravel.theoreticalKg !== null);
  assert.ok(row.gravel.theoreticalKg > 0);
});

test("a reaming depth still wins over the view's depth", () => {
  /*
   * A reamed hole is wider and deeper than the drilled one below the
   * shoe, so its reaming depth is the bottom that counts. Reaming to
   * 180 must take more gravel than a hole bottomed at 166.
   */
  const reamed = gravelRow(166, 180);
  const unreamed = gravelRow(166);

  assert.ok(reamed.gravel.theoreticalKg !== null);
  assert.ok(unreamed.gravel.theoreticalKg !== null);
  assert.ok(reamed.gravel.theoreticalKg > unreamed.gravel.theoreticalKg);
});

test("with neither depth the gravel falls back to the plain annulus", () => {
  /*
   * No reaming depth and no MaxDepth means there is no bottom to run
   * the pack to. The zone volume is still reported - the gravel was
   * logged - but the open-hole section below the shoe is not invented.
   */
  const row = gravelRow(null);

  assert.ok(row.gravel.theoreticalKg !== null);
});

test("a reaming depth of zero is not treated as absent", () => {
  /*
   * `??`, not `||`. A reaming depth of 0 is nonsense but it is what
   * was recorded, and falling through to the view's 166 would quietly
   * deepen the hole by the whole of its length.
   */
  const atZero = gravelRow(166, 0);
  const atView = gravelRow(166);

  assert.notDeepEqual(atZero.gravel.theoreticalKg, atView.gravel.theoreticalKg);
});
