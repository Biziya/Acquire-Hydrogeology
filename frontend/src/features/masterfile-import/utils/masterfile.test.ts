import { test } from "node:test";
import assert from "node:assert/strict";

import {
  asBoolean,
  asNumber,
  asText,
  cellRef,
  labelled,
  readLabelledValues,
} from "./sheetGrid.ts";

import {
  normaliseHoleId,
  parseMasterfile,
  SHEET,
} from "./parseMasterfile.ts";

import { resolveMasterfile } from "./resolveMasterfile.ts";
import { compareFinalDepth } from "./resolve/finalDepth.ts";
import { matchByName, normaliseName } from "./resolve/matching.ts";
import type { MasterfileReference } from "./resolve/types.ts";

/* ------------------------------------------------------------------ */
/* Cell values                                                         */
/* ------------------------------------------------------------------ */

test("a cached formula error is not data", () => {
  /*
   * The masterfile carries #VALUE!, #DIV/0! and #NAME? in several
   * cells. Read as text they would be written to the database.
   */
  assert.equal(asText("#VALUE!"), null);
  assert.equal(asText("#DIV/0!"), null);
  assert.equal(asNumber("#DIV/0!"), null);
});

test("blank cells read as nothing, not as an empty string", () => {
  assert.equal(asText(null), null);
  assert.equal(asText("   "), null);
  assert.equal(asNumber(null), null);
});

test("numbers survive a comma decimal and a thin space", () => {
  assert.equal(asNumber("1 234,5"), 1234.5);
  assert.equal(asNumber("8.5"), 8.5);
  assert.equal(asNumber(142), 142);
});

test("yes and no read as booleans", () => {
  assert.equal(asBoolean("Yes"), true);
  assert.equal(asBoolean("No"), false);
  assert.equal(asBoolean("maybe"), null);
});

test("an A1 reference finds its cell", () => {
  const grid = [
    ["a", "b"],
    ["c", "d"],
  ];

  assert.equal(cellRef(grid, "A1"), "a");
  assert.equal(cellRef(grid, "B2"), "d");
  assert.equal(cellRef(grid, "Z9"), null);
});

/* ------------------------------------------------------------------ */
/* Label lookup                                                        */
/* ------------------------------------------------------------------ */

const generalInfoGrid = [
  ["Key", "Value", null, "Well File  - version 8.1 - 2026-06-21"],
  ["Project ID", "IZO_450_056_39_B_"],
  ["Hole ID", "IZO_450_056_39_B_"],
  ["Hole Type", "Technology"],
  ["Purpose", "Injector"],
  ["Drilling subcontractor", "Ordgeo LLC"],
  ["Rig", "P18"],
  ["Final Depth Instruction", 142, "m"],
  ["Diameter", 8.5, "inch"],
  ["Coring", "No"],
  ["Nominal Diameter Upper Casing", 100, "mm"],
  ["Screen Material", "SS"],
  ["Screen Slot", 0.75, "mm"],
  ["Clay plug type", "Dantonit"],
  ["Gravel Size", "1 - 2", "mm"],
  ["Supplier Crossover", "Stüwa"],
];

test("labels are read whatever their spacing and case", () => {
  const values = readLabelledValues(generalInfoGrid);

  assert.equal(labelled(values, "hole  ID"), "IZO_450_056_39_B_");
  assert.equal(labelled(values, "RIG"), "P18");
});

test("a field may name several spellings of its label", () => {
  const values = readLabelledValues(generalInfoGrid);

  // The first alias is absent; the second is the one this file uses.
  assert.equal(labelled(values, "Subcontractor", "Drilling subcontractor"), "Ordgeo LLC");
});

test("a label matches on its opening words", () => {
  const values = readLabelledValues([
    ["Top Screen Realised - from ground", 110],
  ]);

  assert.equal(labelled(values, "Top Screen Realised"), 110);
});

test("a label repeated further down does not overwrite the first", () => {
  const values = readLabelledValues([
    ["Rig", "P18"],
    ["Rig", "caption in a drawing"],
  ]);

  assert.equal(labelled(values, "Rig"), "P18");
});

/* ------------------------------------------------------------------ */
/* The hole id                                                         */
/* ------------------------------------------------------------------ */

test("the masterfile's trailing underscore is trimmed", () => {
  /*
   * The workbook writes "IZO_450_056_39_B_" where the database holds
   * "IZO_450_056_39_B". Matching the raw text would miss every hole.
   */
  assert.equal(normaliseHoleId("IZO_450_056_39_B_"), "IZO_450_056_39_B");
  assert.equal(normaliseHoleId("  IZO_450_B __ "), "IZO_450_B");
  assert.equal(normaliseHoleId(""), null);
  assert.equal(normaliseHoleId(null), null);
});

/* ------------------------------------------------------------------ */
/* Parsing                                                             */
/* ------------------------------------------------------------------ */

function workbook(extra: Record<string, unknown[][]> = {}) {
  return {
    [SHEET.generalInfo]: generalInfoGrid,
    ...extra,
  } as never;
}

test("general info is read by label, not by row number", () => {
  const parsed = parseMasterfile(workbook());

  assert.equal(parsed.holeId, "IZO_450_056_39_B");
  assert.equal(parsed.generalInfo?.rig, "P18");
  assert.equal(parsed.generalInfo?.finalDepthInstruction, 142);
  assert.equal(parsed.generalInfo?.isCoring, false);
  assert.equal(parsed.generalInfo?.screenSlot, 0.75);
  assert.equal(parsed.version, "Well File  - version 8.1 - 2026-06-21");
});

test("sheets that are absent are reported, not invented", () => {
  const parsed = parseMasterfile(workbook());

  assert.ok(parsed.sheetsFound.includes(SHEET.generalInfo));
  assert.ok(parsed.sheetsMissing.includes(SHEET.caliper));
  assert.equal(parsed.caliper, null);
});

test("the caliper's blank tail is not imported as readings", () => {
  const caliper: unknown[][] = [
    ["Depth", "CAL"],
    ["m", "MM"],
    [0, 226.9],
    [0.1, 226.9],
    [null, null],
  ];

  // The sheet runs to 20,000 rows whatever the hole's depth.
  for (let index = 0; index < 50; index += 1) caliper.push([null, null]);

  const parsed = parseMasterfile(workbook({ [SHEET.caliper]: caliper }));

  assert.equal(parsed.caliper?.readings.length, 2);
  assert.equal(parsed.caliper?.finalDepthM, 0.1);
  assert.equal(parsed.caliper?.bitDiameterMm, 226.9);
});

test("a screen joint is marked by an S in the diameter column", () => {
  const tubing: unknown[][] = [];
  while (tubing.length < 14) tubing.push([]);

  const row = (sequence: number, length: number, diameter: unknown, total: number) => {
    const cells: unknown[] = new Array(22).fill(null);
    cells[16] = sequence;
    cells[18] = length;
    cells[20] = diameter;
    cells[21] = total;
    return cells;
  };

  tubing.push(row(1, 0.15, 100, 0.15));
  tubing.push(row(2, 5.73, 100, 5.88));
  tubing.push(row(3, 5.655, "S", 11.535));

  const parsed = parseMasterfile(workbook({ [SHEET.tubing]: tubing }));

  assert.equal(parsed.tubing?.intervals.length, 3);
  assert.equal(parsed.tubing?.intervals[2].isScreen, true);
  assert.equal(parsed.tubing?.intervals[2].diameter, null);
  assert.equal(parsed.tubing?.intervals[0].isScreen, false);
});

test("intervals come back in sequence order, bottom joint first", () => {
  const tubing: unknown[][] = [];
  while (tubing.length < 14) tubing.push([]);

  const row = (sequence: number, length: number) => {
    const cells: unknown[] = new Array(22).fill(null);
    cells[16] = sequence;
    cells[18] = length;
    return cells;
  };

  tubing.push(row(3, 5));
  tubing.push(row(1, 0.15));
  tubing.push(row(2, 6));

  const parsed = parseMasterfile(workbook({ [SHEET.tubing]: tubing }));

  assert.deepEqual(
    parsed.tubing?.intervals.map((interval) => interval.sequence),
    [1, 2, 3],
  );
});

/* ------------------------------------------------------------------ */
/* Name matching                                                       */
/* ------------------------------------------------------------------ */

test("diacritics do not stop a match", () => {
  assert.equal(normaliseName("Stüwa"), "stuwa");

  const { row } = matchByName([{ id: "S1", name: "Stuwa" }], "Stüwa");

  assert.equal(row?.id, "S1");
});

test("a suffix such as LLC is matched but flagged", () => {
  const { row, exact } = matchByName(
    [{ id: "SC1", name: "Ordgeo" }],
    "Ordgeo LLC",
  );

  assert.equal(row?.id, "SC1");
  assert.equal(exact, false);
});

test("gel cement is not matched to cement", () => {
  /*
   * The regression this exists for: a plain substring test matched
   * "Gel Cement" against a "Cement" row, which would have imported a
   * gel cement phase as ordinary cement.
   */
  const { row } = matchByName([{ id: "P7", name: "Cement" }], "Gel Cement");

  assert.equal(row, null);
});

test("an ambiguous near match is refused rather than guessed", () => {
  /*
   * Both rows begin with the value, so there is no way to tell which
   * was meant. Saying so beats picking one.
   */
  const { row } = matchByName(
    [
      { id: "A", name: "Ordgeo LLC" },
      { id: "B", name: "Ordgeo Drilling" },
    ],
    "Ordgeo",
  );

  assert.equal(row, null);
});

test("a longer name is still matched when only one row fits", () => {
  const { row, exact } = matchByName(
    [
      { id: "A", name: "Ordgeo" },
      { id: "B", name: "Erdene Drilling" },
    ],
    "Ordgeo LLC",
  );

  assert.equal(row?.id, "A");
  assert.equal(exact, false);
});

test("nothing to match is not a failure", () => {
  const { row, exact } = matchByName([{ id: "A", name: "x" }], null);

  assert.equal(row, null);
  assert.equal(exact, true);
});

/* ------------------------------------------------------------------ */
/* Resolution                                                          */
/* ------------------------------------------------------------------ */

const reference: MasterfileReference = {
  clients: [],
  subContractors: [{ id: "SC1", name: "Ordgeo" }],
  suppliers: [{ id: "S1", name: "Stuwa" }],
  employees: [],
  rigs: [{ id: "R1", name: "P18" }],
  screenMaterials: [{ id: "SM1", name: "SS" }],
  gravelSizes: [{ id: "G1", name: "1 - 2" }],
  clayPlugTypes: [],
  threadTypes: [],
  diameters: [{ id: "D3", value: "8.5", unit: "inch" }],
  casingEquipments: [
    { id: "CAS", nameEn: "Casing", category: "Casing" },
    { id: "SCR", nameEn: "Screen", category: "Screen" },
  ],
  completionPhases: [],
};

const parsedFile = parseMasterfile(workbook());

test("a hole the database has never heard of blocks the import", () => {
  const resolved = resolveMasterfile(parsedFile, reference, [
    { projectId: "OTHER", drillHoles: [{ holeId: "SOMETHING_ELSE" } as never] },
  ]);

  assert.equal(resolved.canImport, false);
  assert.equal(resolved.hole, null);

  const blocker = resolved.issues.find((issue) => issue.severity === "blocker");

  assert.ok(blocker);
  assert.match(blocker.message, /No drillhole called/);
  assert.match(blocker.message, /IZO_450_056_39_B/);
});

test("a hole that exists resolves, trailing underscore and all", () => {
  const resolved = resolveMasterfile(parsedFile, reference, [
    {
      projectId: "IZO_450",
      drillHoles: [{ holeId: "IZO_450_056_39_B", maxDepth: 142 } as never],
    },
  ]);

  assert.equal(resolved.canImport, true);
  assert.equal(resolved.hole?.holeId, "IZO_450_056_39_B");
  assert.equal(resolved.generalInfo?.rigId, "R1");
  assert.equal(resolved.generalInfo?.screenMaterialId, "SM1");
  assert.equal(resolved.generalInfo?.diameterId, "D3");
});

test("a value missing from the reference tables warns and leaves the field empty", () => {
  const resolved = resolveMasterfile(parsedFile, reference, [
    {
      projectId: "IZO_450",
      drillHoles: [{ holeId: "IZO_450_056_39_B", maxDepth: 142 } as never],
    },
  ]);

  // The clay plug list is empty, so "Dantonit" cannot be matched.
  const warning = resolved.issues.find(
    (issue) => issue.field === "Clay plug type",
  );

  assert.ok(warning);
  assert.equal(warning.severity, "warning");
  assert.equal(warning.value, "Dantonit");
  assert.equal(resolved.generalInfo?.clayPlugType, undefined);

  // An unmatched value is a warning, never a blocker.
  assert.equal(resolved.canImport, true);
});

test("a near match is accepted but raised for checking", () => {
  const resolved = resolveMasterfile(parsedFile, reference, [
    {
      projectId: "IZO_450",
      drillHoles: [{ holeId: "IZO_450_056_39_B", maxDepth: 142 } as never],
    },
  ]);

  assert.equal(resolved.generalInfo?.subContractorId, "SC1");

  const note = resolved.issues.find(
    (issue) => issue.field === "Drilling subcontractor",
  );

  assert.ok(note);
  assert.equal(note.severity, "note");
  assert.match(note.message, /Ordgeo LLC.*Ordgeo/);
});

test("No Reaming is not looked up as a diameter", () => {
  const parsed = parseMasterfile(
    workbook({
      [SHEET.generalInfo]: [
        ...generalInfoGrid,
        ["Reaming Diameter", "No Reaming", "inch"],
      ],
    }),
  );

  const resolved = resolveMasterfile(parsed, reference, [
    {
      projectId: "IZO_450",
      drillHoles: [{ holeId: "IZO_450_056_39_B", maxDepth: 142 } as never],
    },
  ]);

  assert.equal(resolved.generalInfo?.reamingDiameterId, undefined);

  assert.ok(
    !resolved.issues.some((issue) => issue.field === "Reaming Diameter"),
  );
});

test("a missing sheet is reported as a warning, not a silent skip", () => {
  const resolved = resolveMasterfile(parsedFile, reference, [
    {
      projectId: "IZO_450",
      drillHoles: [{ holeId: "IZO_450_056_39_B", maxDepth: 142 } as never],
    },
  ]);

  const missing = resolved.issues.filter(
    (issue) => issue.field === "Sheet" && issue.severity === "warning",
  );

  assert.ok(missing.length >= 1);
  assert.ok(missing.some((issue) => issue.sheet === SHEET.caliper));
});

test("the completion instruction says plainly that it is not imported", () => {
  const resolved = resolveMasterfile(parsedFile, reference, [
    {
      projectId: "IZO_450",
      drillHoles: [{ holeId: "IZO_450_056_39_B", maxDepth: 142 } as never],
    },
  ]);

  assert.ok(
    resolved.issues.some(
      (issue) =>
        issue.sheet === SHEET.completion && /not imported yet/.test(issue.message),
    ),
  );
});

/* ------------------------------------------------------------------ */
/* Correcting a mismatch                                               */
/* ------------------------------------------------------------------ */

const projectsWithHole = [
  {
    projectId: "IZO_450",
    drillHoles: [{ holeId: "IZO_450_056_39_B", maxDepth: 142 } as never],
  },
];

function resolveWith(overrides = {}) {
  return resolveMasterfile(
    parsedFile,
    { ...reference, clayPlugTypes: [{ id: "CP9", name: "Bentonite" }] },
    projectsWithHole,
    overrides,
  );
}

test("an unmatched value offers the list to choose from", () => {
  const issue = resolveWith().issues.find(
    (item) => item.field === "Clay plug type",
  );

  assert.ok(issue);
  assert.equal(issue.severity, "warning");
  assert.deepEqual(issue.options, [{ id: "CP9", name: "Bentonite" }]);
  assert.equal(issue.key, "generalInfo.clay-plug-type");
});

test("choosing a value puts it in the model", () => {
  const resolved = resolveWith({ "generalInfo.clay-plug-type": "CP9" });

  /*
   * By name, not by id: the Materials card writes the product name
   * into this column, so an id here would leave the dropdown blank on
   * every imported hole.
   */
  assert.equal(resolved.generalInfo?.clayPlugType, "Bentonite");
});

test("the clay plug is stored by name, as the sheet's own dropdown writes it", () => {
  const resolved = resolveMasterfile(
    parsedFile,
    { ...reference, clayPlugTypes: [{ id: "CP1", name: "Dantonit" }] },
    projectsWithHole,
  );

  assert.equal(resolved.generalInfo?.clayPlugType, "Dantonit");
});

test("a corrected value stops being a warning and says what was set", () => {
  const resolved = resolveWith({ "generalInfo.clay-plug-type": "CP9" });

  const issue = resolved.issues.find(
    (item) => item.key === "generalInfo.clay-plug-type",
  );

  assert.ok(issue);
  assert.equal(issue.severity, "note");
  assert.equal(issue.corrected, true);
  assert.equal(issue.resolvedId, "CP9");
  assert.match(issue.message, /set to "Bentonite"/);
});

test("choosing empty is remembered as a decision, not as unanswered", () => {
  const resolved = resolveWith({ "generalInfo.clay-plug-type": "" });

  assert.equal(resolved.generalInfo?.clayPlugType, undefined);

  const issue = resolved.issues.find(
    (item) => item.key === "generalInfo.clay-plug-type",
  );

  assert.ok(issue);
  assert.equal(issue.corrected, true);
  assert.match(issue.message, /left empty on purpose/);
});

test("a correction can override a near match that was wrong", () => {
  // "Ordgeo LLC" matches "Ordgeo" on its own; this picks the other one.
  const resolved = resolveMasterfile(
    parsedFile,
    {
      ...reference,
      subContractors: [
        { id: "SC1", name: "Ordgeo" },
        { id: "SC2", name: "Ordgeo Drilling LLC" },
      ],
    },
    projectsWithHole,
    { "generalInfo.drilling-subcontractor": "SC2" },
  );

  assert.equal(resolved.generalInfo?.subContractorId, "SC2");
});

test("an unknown override id leaves the field empty rather than inventing one", () => {
  const resolved = resolveWith({ "generalInfo.clay-plug-type": "NOT_A_ROW" });

  assert.equal(resolved.generalInfo?.clayPlugType, undefined);
});

test("a correction does not disturb the fields beside it", () => {
  const before = resolveWith();
  const after = resolveWith({ "generalInfo.clay-plug-type": "CP9" });

  assert.equal(after.generalInfo?.rigId, before.generalInfo?.rigId);
  assert.equal(
    after.generalInfo?.screenMaterialId,
    before.generalInfo?.screenMaterialId,
  );
});

test("a phase used in several rows is one decision, not one per row", () => {
  const logGrid: unknown[][] = [];
  while (logGrid.length < 10) logGrid.push([]);

  const entry = (from: Date, phase: string) => {
    const cells: unknown[] = new Array(13).fill(null);
    cells[5] = from;
    cells[9] = phase;
    return cells;
  };

  logGrid.push(entry(new Date("2026-10-08T08:00:00Z"), "Water Circulation"));
  logGrid.push(entry(new Date("2026-10-08T09:00:00Z"), "Water Circulation"));
  logGrid.push(entry(new Date("2026-10-08T10:00:00Z"), "Water Circulation"));

  const parsed = parseMasterfile(
    workbook({ [SHEET.logCompletion]: logGrid }),
  );

  const phaseReference = {
    ...reference,
    completionPhases: [{ id: "P12", name: "Circulation" }],
  };

  const before = resolveMasterfile(parsed, phaseReference, projectsWithHole);

  const phaseIssues = before.issues.filter((item) =>
    item.key.startsWith("logPhase."),
  );

  // Three rows, one decision.
  assert.equal(phaseIssues.length, 1);
  assert.equal(before.logCompletion?.entries.length, 3);
  assert.ok(before.logCompletion?.entries.every((e) => e.phaseId === null));

  const after = resolveMasterfile(parsed, phaseReference, projectsWithHole, {
    [phaseIssues[0].key]: "P12",
  });

  // One correction fixes every row that used it.
  assert.ok(after.logCompletion?.entries.every((e) => e.phaseId === "P12"));
});

/* ------------------------------------------------------------------ */
/* Caliper readings above ground                                       */
/* ------------------------------------------------------------------ */

function caliperWorkbook() {
  const caliper: unknown[][] = [
    ["Depth", "CAL"],
    ["m", "MM"],
    // The sheet starts above the collar so its first step has a
    // previous depth to measure against.
    [-0.2, 226.9],
    [-0.1, 226.9],
    [0, 226.9],
    [0.1, 225.4],
    [0.2, 224.8],
  ];

  return parseMasterfile(workbook({ [SHEET.caliper]: caliper }));
}

test("the parse keeps the file's readings exactly as written", () => {
  // Faithful at this stage: what the database will accept is decided
  // when the model is built, not when the sheet is read.
  assert.equal(caliperWorkbook().caliper?.readings.length, 5);
  assert.equal(caliperWorkbook().caliper?.readings[0].depth, -0.2);
});

test("readings above ground are left out of what gets saved", () => {
  /*
   * The database stores depths from ground level down and rejects
   * anything negative, which is what made the first import fail with
   * "Reading depths cannot be negative (found -0.1)".
   */
  const resolved = resolveMasterfile(
    caliperWorkbook(),
    reference,
    projectsWithHole,
  );

  assert.equal(resolved.caliper?.readings.length, 3);
  assert.ok(resolved.caliper?.readings.every((row) => row.depth >= 0));
});

test("dropping them is reported, not done quietly", () => {
  const resolved = resolveMasterfile(
    caliperWorkbook(),
    reference,
    projectsWithHole,
  );

  const note = resolved.issues.find((issue) => issue.key === "caliper.aboveGround");

  assert.ok(note);
  assert.equal(note.severity, "note");
  assert.match(note.message, /2 readings above ground level were left out/);
  assert.match(note.message, /down to -0\.2 m/);
});

test("the shallowest remaining reading becomes the seed", () => {
  const resolved = resolveMasterfile(
    caliperWorkbook(),
    reference,
    projectsWithHole,
  );

  assert.equal(resolved.caliper?.readings[0].depth, 0);
  assert.equal(resolved.caliper?.readings[0].isSeed, true);
  assert.ok(resolved.caliper?.readings.slice(1).every((row) => !row.isSeed));
});

test("the bit diameter is read after the above-ground rows have gone", () => {
  const resolved = resolveMasterfile(
    caliperWorkbook(),
    reference,
    projectsWithHole,
  );

  assert.equal(resolved.caliper?.bitDiameterMm, 226.9);
  assert.equal(resolved.caliper?.finalDepthM, 0.2);
});

test("the note agrees with its subject", () => {
  const caliper: unknown[][] = [
    ["Depth", "CAL"],
    ["m", "MM"],
    [-0.1, 226.9],
    [0, 226.9],
  ];

  const resolved = resolveMasterfile(
    parseMasterfile(workbook({ [SHEET.caliper]: caliper })),
    reference,
    projectsWithHole,
  );

  const note = resolved.issues.find((issue) => issue.key === "caliper.aboveGround");

  assert.ok(note);
  assert.match(note.message, /1 reading above ground level was left out/);
});

test("a log that is entirely above ground saves nothing at all", () => {
  const caliper: unknown[][] = [
    ["Depth", "CAL"],
    ["m", "MM"],
    [-0.2, 226.9],
    [-0.1, 226.9],
  ];

  const resolved = resolveMasterfile(
    parseMasterfile(workbook({ [SHEET.caliper]: caliper })),
    reference,
    projectsWithHole,
  );

  assert.equal(resolved.caliper, null);
});

/* ------------------------------------------------------------------ */
/* Reaming                                                             */
/* ------------------------------------------------------------------ */

function withReaming(diameter: string, depth?: number) {
  const rows = [...generalInfoGrid, ["Reaming Diameter", diameter, "inch"]];

  if (depth !== undefined) {
    rows.push(["Reaming Depth Instruction", depth, "m"]);
  }

  return resolveMasterfile(
    parseMasterfile(workbook({ [SHEET.generalInfo]: rows })),
    reference,
    projectsWithHole,
  );
}

test('"No Reaming" in the workbook means the hole is not reamed', () => {
  assert.equal(withReaming("No Reaming").generalInfo?.isReaming, false);
});

test("a named reaming diameter means the hole is reamed", () => {
  assert.equal(withReaming("8.5").generalInfo?.isReaming, true);
});

test("a reaming depth on its own is enough to count as reamed", () => {
  assert.equal(withReaming("No Reaming", 120).generalInfo?.isReaming, true);
});

test("a hole with nothing said about reaming is not reamed", () => {
  const resolved = resolveMasterfile(
    parsedFile,
    reference,
    projectsWithHole,
  );

  assert.equal(resolved.generalInfo?.isReaming, false);
});

/* ------------------------------------------------------------------ */
/* The final depth comes from the view                                 */
/* ------------------------------------------------------------------ */

test("a view depth matching the workbook is no issue at all", () => {
  assert.deepEqual(compareFinalDepth(142, 142), { kind: "agrees" });
});

test("a workbook with no final depth of its own has nothing to disagree", () => {
  // Plenty of the older spreadsheets leave the cell empty.
  assert.deepEqual(compareFinalDepth(142, null), { kind: "agrees" });
  assert.deepEqual(compareFinalDepth(142, undefined), { kind: "agrees" });
});

test("a hole the view has no depth for is reported as such", () => {
  assert.deepEqual(compareFinalDepth(null, 142), { kind: "no-view-depth" });
  assert.deepEqual(compareFinalDepth(undefined, 142), {
    kind: "no-view-depth",
  });
});

test("a missing view depth is reported even with nothing to compare", () => {
  // The blocker is about the view, not about the workbook.
  assert.deepEqual(compareFinalDepth(null, null), { kind: "no-view-depth" });
});

test("a view depth of zero is a depth, not a blank", () => {
  /*
   * 0 m is ground level. Treating it as absent would block the import
   * of a hole acQuire has a perfectly good - if strange - depth for.
   */
  assert.deepEqual(compareFinalDepth(0, 0), { kind: "agrees" });

  assert.deepEqual(compareFinalDepth(0, 142), {
    kind: "disagrees",
    viewDepth: 0,
    masterfileDepth: 142,
  });
});

test("a workbook depth of zero disagrees with a real view depth", () => {
  assert.deepEqual(compareFinalDepth(142, 0), {
    kind: "disagrees",
    viewDepth: 142,
    masterfileDepth: 0,
  });
});

test("the two depths are reported when they differ", () => {
  assert.deepEqual(compareFinalDepth(165, 142), {
    kind: "disagrees",
    viewDepth: 165,
    masterfileDepth: 142,
  });
});

test("a difference below a millimetre is not worth raising", () => {
  /*
   * Excel hands back 165.99999999999997 for a cell reading 166, and
   * the column is DECIMAL(9,3) anyway, so sub-millimetre noise is not
   * a disagreement.
   */
  assert.deepEqual(compareFinalDepth(166, 165.99999999999997), {
    kind: "agrees",
  });

  assert.equal(compareFinalDepth(166, 166.01).kind, "disagrees");
});

/* How the importer acts on it */

test("a hole with no MaxDepth blocks the import", () => {
  const resolved = resolveMasterfile(parsedFile, reference, [
    {
      projectId: "IZO_450",
      drillHoles: [{ holeId: "IZO_450_056_39_B", maxDepth: null } as never],
    },
  ]);

  assert.equal(resolved.canImport, false);

  const blocker = resolved.issues.find(
    (issue) => issue.key === "hole.maxDepth",
  );

  assert.ok(blocker);
  assert.equal(blocker.severity, "blocker");
  assert.match(blocker.message, /no final depth recorded/);
});

test("a hole that does not exist is not also blamed for its depth", () => {
  // One blocker, naming the real problem.
  const resolved = resolveMasterfile(parsedFile, reference, [
    { projectId: "OTHER", drillHoles: [{ holeId: "SOMETHING_ELSE" } as never] },
  ]);

  assert.equal(
    resolved.issues.filter((issue) => issue.key === "hole.maxDepth").length,
    0,
  );
});

test("a workbook that disagrees with the view warns, naming both depths", () => {
  /*
   * This is migration tooling for years of old spreadsheets, so a
   * disagreement is worth surfacing while somebody is looking at it.
   * It does not stop the import: the view wins either way.
   */
  const resolved = resolveMasterfile(parsedFile, reference, [
    {
      projectId: "IZO_450",
      drillHoles: [{ holeId: "IZO_450_056_39_B", maxDepth: 165 } as never],
    },
  ]);

  assert.equal(resolved.canImport, true);

  const warning = resolved.issues.find(
    (issue) => issue.key === "hole.maxDepth",
  );

  assert.ok(warning);
  assert.equal(warning.severity, "warning");
  assert.match(warning.message, /142/);
  assert.match(warning.message, /165/);
});

test("a workbook that agrees with the view says nothing", () => {
  const resolved = resolveMasterfile(parsedFile, reference, [
    {
      projectId: "IZO_450",
      drillHoles: [{ holeId: "IZO_450_056_39_B", maxDepth: 142 } as never],
    },
  ]);

  assert.equal(
    resolved.issues.filter((issue) => issue.key === "hole.maxDepth").length,
    0,
  );
});
