// src/utils/masterfile/parseMasterfile.ts
//
// Pulls a masterfile's sheets apart into plain values.
//
// Nothing here touches the database or the reference tables: this stage
// only reads what the workbook says. Names stay as the workbook wrote
// them ("Ordgeo LLC", "SS", "P18") and are turned into ids later, so
// the two failure modes - "the sheet is laid out differently" and "that
// product is not in the reference tables" - stay apart and can be
// reported separately.
//
// Kept free of imports beyond the grid helpers so it can be unit tested
// with literal arrays.

import {
  asBoolean,
  asDateTime,
  asNumber,
  asText,
  cellRef,
  labelled,
  readLabelledValues,
  type CellValue,
  type SheetGrid,
  type WorkbookGrid,
} from "./sheetGrid.ts";

/** The sheets this importer reads, by the name the workbook gives them. */
export const SHEET = {
  generalInfo: "General_Info",
  tubing: "Tubing_Instru",
  completion: "Completion_Instru",
  caliper: "Caliper",
  logCompletion: "Log_Completion",
  inputReport: "Input_Report",
} as const;

/** Every sheet value, as the workbook wrote it. */
export type ParsedGeneralInfo = {
  projectId: string | null;
  holeId: string | null;
  holeType: string | null;
  purpose: string | null;
  client: string | null;
  subcontractor: string | null;
  hydrogeologist: string | null;
  supervisor: string | null;
  date: string | null;
  coordinateSystem: string | null;
  x: number | null;
  y: number | null;
  z: number | null;
  rig: string | null;
  finalDepthInstruction: number | null;
  diameter: number | null;
  diameterUnit: string | null;
  isCoring: boolean | null;
  topCoringDepth: number | null;
  bottomCoringDepth: number | null;
  reamingDepthInstruction: number | null;
  reamingDiameter: string | null;
  nominalDiameterUpperCasing: number | null;
  isCrossoverReducer: boolean | null;
  nominalDiameterLowerCasing: number | null;
  centralizerCount: number | null;
  threadType: string | null;
  screenMaterial: string | null;
  screenSlot: number | null;
  clayPlugType: string | null;
  gravelSize: string | null;
  supplierUpperCasing: string | null;
  supplierCrossover: string | null;
  supplierLowerCasing: string | null;
  supplierCentraliser: string | null;
  supplierScreen: string | null;
  supplierClay: string | null;
  supplierGravel: string | null;
  supplierCement: string | null;
  supplierGelCement: string | null;
};

export type ParsedInterval = {
  sequence: number;
  length: number;
  /** The workbook writes "S" in this column for a screen joint. */
  diameter: number | null;
  isScreen: boolean;
  totalLength: number | null;
};

export type ParsedTubing = {
  diameterDn: number | null;
  diameterOd: number | null;
  lowerDn: number | null;
  lowerOd: number | null;
  intervals: ParsedInterval[];
};

export type ParsedCaliperReading = { depth: number; caliper: number | null };

export type ParsedCaliper = {
  readings: ParsedCaliperReading[];
  bitDiameterMm: number | null;
  finalDepthM: number | null;
  casingVolumeL: number | null;
};

export type ParsedLogEntry = {
  sequence: number;
  fromDateTime: string | null;
  depthBottom: number | null;
  depthTop: number | null;
  /** Phase name as written; resolved to an id later. */
  phase: string | null;
  bags: number | null;
  weightKg: number | null;
  comment: string;
};

export type ParsedLog = {
  startDateTime: string | null;
  rods: { sequence: number; length: number; totalLength: number | null }[];
  entries: ParsedLogEntry[];
};

export type ParsedDevelopment = {
  sequence: number;
  date: string | null;
  startTime: string | null;
  endTime: string | null;
  developmentType: string;
  pressureBar: number | null;
  columnDepthM: number | null;
  flowRateM3h: number | null;
  waterQuality: string;
  ecMsCm: number | null;
  ph: number | null;
  decenterM: number | null;
};

export type ParsedInputReport = {
  cementPlugTopM: number | null;
  clayPlugTopM: number | null;
  gravelTopM: number | null;
  topScreenRealisedM: number | null;
  bottomScreenRealisedM: number | null;
  drillingStartDateTime: string | null;
  drillingEndDateTime: string | null;
  finalDepthM: number | null;
  cementPlugDensity: number | null;
  gelCementDensity: number | null;
  headCementDensity: number | null;
  circulationVolumeM3: number | null;
  waterQualityAfterCirculation: string;
  deviationScreenM: number | null;
  loggingPhase4Date: string | null;
  loggingPhase4Spr: number | null;
  loggingPhase4Dll3: number | null;
  developments: ParsedDevelopment[];
};

export type ParsedMasterfile = {
  /** The version stamp in General_Info!D1, as written. */
  version: string | null;
  holeId: string | null;
  projectId: string | null;

  /** Which of the sheets we read were present. */
  sheetsFound: string[];
  sheetsMissing: string[];

  generalInfo: ParsedGeneralInfo | null;
  tubing: ParsedTubing | null;
  caliper: ParsedCaliper | null;
  logCompletion: ParsedLog | null;
  inputReport: ParsedInputReport | null;
};

/**
 * Trailing underscores and spaces.
 *
 * The masterfile writes its hole as "IZO_450_056_39_B_" where the
 * database holds "IZO_450_056_39_B". Matching on the raw text would
 * miss every hole, so both ends are trimmed before comparison.
 */
export function normaliseHoleId(value: string | null): string | null {
  if (value === null) return null;

  const trimmed = value.trim().replace(/[_\s]+$/, "");

  return trimmed === "" ? null : trimmed;
}

function parseGeneralInfo(grid: SheetGrid): ParsedGeneralInfo {
  const values = readLabelledValues(grid);
  const at = (...aliases: string[]): CellValue => labelled(values, ...aliases);

  return {
    projectId: asText(at("Project ID")),
    holeId: asText(at("Hole ID", "Well ID")),
    holeType: asText(at("Hole Type")),
    purpose: asText(at("Purpose")),
    client: asText(at("Client")),
    subcontractor: asText(at("Drilling subcontractor", "Subcontractor")),
    hydrogeologist: asText(at("Hydrogeologist")),
    supervisor: asText(at("Supervisor")),
    date: asDateTime(at("Date")),
    coordinateSystem: asText(at("Coordinate system")),
    x: asNumber(at("X")),
    y: asNumber(at("Y")),
    z: asNumber(at("Z")),
    rig: asText(at("Rig")),
    finalDepthInstruction: asNumber(at("Final Depth Instruction")),
    diameter: asNumber(at("Diameter")),
    // The unit sits one column right of the value.
    diameterUnit: null,
    isCoring: asBoolean(at("Coring")),
    topCoringDepth: asNumber(at("Top Coring Depth")),
    bottomCoringDepth: asNumber(at("Bottom Coring Depth")),
    reamingDepthInstruction: asNumber(at("Reaming Depth Instruction")),
    reamingDiameter: asText(at("Reaming Diameter")),
    nominalDiameterUpperCasing: asNumber(
      at("Nominal Diameter Upper Casing"),
    ),
    isCrossoverReducer: asBoolean(at("Reducer - Crossover", "Reducer")),
    nominalDiameterLowerCasing: asNumber(
      at("Nominal Diameter Lower Casing"),
    ),
    centralizerCount: asNumber(at("Number of centraliser", "Centraliser")),
    threadType: asText(at("Thread type")),
    screenMaterial: asText(at("Screen Material")),
    screenSlot: asNumber(at("Screen Slot")),
    clayPlugType: asText(at("Clay plug type")),
    gravelSize: asText(at("Gravel Size")),
    supplierUpperCasing: asText(at("Supplier Upper Casing")),
    supplierCrossover: asText(at("Supplier Crossover")),
    supplierLowerCasing: asText(at("Supplier Lower Casing")),
    supplierCentraliser: asText(at("Supplier Centraliser")),
    supplierScreen: asText(at("Supplier Screen")),
    supplierClay: asText(at("Supplier Clay")),
    supplierGravel: asText(at("Supplier Gravel")),
    supplierCement: asText(at("Supplier Cement")),
    supplierGelCement: asText(at("Supplier Gel Cement")),
  };
}

/* Zero-indexed columns of the two interval blocks on Tubing_Instru. */
const INTERVAL_BLOCKS = [
  { sequence: 16, length: 18, diameter: 20, total: 21 }, // Q, S, U, V
  { sequence: 23, length: 24, diameter: 27, total: 28 }, // X, Y, AB, AC
];

function parseTubing(grid: SheetGrid): ParsedTubing {
  const intervals: ParsedInterval[] = [];

  /*
   * The joints are listed from the bottom up, in two side-by-side
   * blocks so a long string fits the printed page: sequence 1 to 35 in
   * the first, 36 upwards in the second. A row with no length is a
   * spare line on the form rather than a joint.
   */
  for (const block of INTERVAL_BLOCKS) {
    for (const row of grid) {
      const sequence = asNumber(row?.[block.sequence] ?? null);
      const length = asNumber(row?.[block.length] ?? null);

      if (sequence === null || length === null || length <= 0) continue;

      const rawDiameter = row?.[block.diameter] ?? null;
      const diameterText = asText(rawDiameter);

      intervals.push({
        sequence,
        length,
        diameter: asNumber(rawDiameter),
        // "S" in the diameter column marks a screen joint.
        isScreen: diameterText?.toUpperCase() === "S",
        totalLength: asNumber(row?.[block.total] ?? null),
      });
    }
  }

  intervals.sort((first, second) => first.sequence - second.sequence);

  return {
    diameterDn: asNumber(cellRef(grid, "U7")),
    diameterOd: asNumber(cellRef(grid, "V7")),
    lowerDn: asNumber(cellRef(grid, "U8")),
    lowerOd: asNumber(cellRef(grid, "V8")),
    intervals,
  };
}

function parseCaliper(grid: SheetGrid): ParsedCaliper {
  const readings: ParsedCaliperReading[] = [];

  /*
   * Two header rows, then depth in A and the caliper in B. Rows whose
   * depth is not a number are the sheet's own blank tail, which runs to
   * twenty thousand rows whether the hole is 140 m or 180 m deep.
   */
  for (let index = 2; index < grid.length; index += 1) {
    const depth = asNumber(grid[index]?.[0] ?? null);

    if (depth === null) continue;

    readings.push({ depth, caliper: asNumber(grid[index]?.[1] ?? null) });
  }

  readings.sort((first, second) => first.depth - second.depth);

  const deepest = readings[readings.length - 1]?.depth ?? null;

  return {
    readings,
    /*
     * The sheet reports volumes, not the bit. The bit shows up as the
     * caliper reading at the top of the hole, which is drilled to gauge
     * before anything washes out.
     */
    bitDiameterMm: readings.find((reading) => reading.caliper !== null)
      ?.caliper ?? null,
    finalDepthM: deepest,
    casingVolumeL: asNumber(cellRef(grid, "H4")),
  };
}

function parseLogCompletion(grid: SheetGrid): ParsedLog {
  const rods: ParsedLog["rods"] = [];
  const entries: ParsedLogEntry[] = [];

  /*
   * Two tables share the sheet. The injection rods run down B/C/D and
   * the completion log down F to M, both starting below the header at
   * row 10 (zero-indexed).
   */
  for (let index = 9; index < grid.length; index += 1) {
    const row = grid[index];
    if (!row) continue;

    const rodSequence = asNumber(row[1] ?? null);
    const rodLength = asNumber(row[2] ?? null);

    if (rodSequence !== null && rodLength !== null && rodLength > 0) {
      rods.push({
        sequence: rodSequence,
        length: rodLength,
        totalLength: asNumber(row[3] ?? null),
      });
    }

    const fromDateTime = asDateTime(row[5] ?? null);
    const phase = asText(row[9] ?? null);

    // A row with neither a time nor a phase is an unused form line.
    if (fromDateTime === null && phase === null) continue;

    entries.push({
      sequence: entries.length + 1,
      fromDateTime,
      depthBottom: asNumber(row[7] ?? null),
      depthTop: asNumber(row[8] ?? null),
      phase,
      bags: asNumber(row[10] ?? null),
      weightKg: asNumber(row[11] ?? null),
      comment: asText(row[12] ?? null) ?? "",
    });
  }

  return {
    startDateTime: asDateTime(cellRef(grid, "H5")),
    rods,
    entries,
  };
}

/** "1899-12-30T06:40:00Z" and friends, as a clock time. */
function asClockTime(value: CellValue): string | null {
  if (value instanceof Date) {
    return value.toISOString().slice(11, 19);
  }

  const text = asText(value);
  if (text === null) return null;

  const match = /(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(text);

  if (!match) return null;

  return `${match[1].padStart(2, "0")}:${match[2]}:${match[3] ?? "00"}`;
}

function parseInputReport(grid: SheetGrid): ParsedInputReport {
  // The left block is label in B, value in C.
  const left = readLabelledValues(grid, { labelColumn: 1, valueColumn: 2 });
  // The invoice block on the right is label in E, value in H.
  const right = readLabelledValues(grid, { labelColumn: 4, valueColumn: 7 });

  const developments: ParsedDevelopment[] = [];

  /*
   * The development runs start under their header at row 4
   * (zero-indexed) and go out to column P.
   */
  for (let index = 3; index < grid.length; index += 1) {
    const row = grid[index];
    if (!row) continue;

    const date = asDateTime(row[4] ?? null);
    const startTime = asClockTime(row[5] ?? null);

    if (date === null && startTime === null) continue;

    developments.push({
      sequence: developments.length + 1,
      date: date ? date.slice(0, 10) : null,
      startTime,
      endTime: asClockTime(row[6] ?? null),
      developmentType: asText(row[8] ?? null) ?? "",
      pressureBar: asNumber(row[9] ?? null),
      columnDepthM: asNumber(row[10] ?? null),
      flowRateM3h: asNumber(row[11] ?? null),
      waterQuality: asText(row[12] ?? null) ?? "",
      ecMsCm: asNumber(row[13] ?? null),
      ph: asNumber(row[14] ?? null),
      decenterM: asNumber(row[15] ?? null),
    });
  }

  return {
    cementPlugTopM: asNumber(labelled(left, "Cement Plug Top")),
    clayPlugTopM: asNumber(labelled(left, "Clay Plug Top")),
    gravelTopM: asNumber(labelled(left, "Gravel Top")),
    topScreenRealisedM: asNumber(labelled(left, "Top Screen Realised")),
    bottomScreenRealisedM: asNumber(labelled(left, "Bottom Screen Realised")),
    drillingStartDateTime: asDateTime(labelled(left, "Start Date Time")),
    drillingEndDateTime: asDateTime(labelled(left, "End Date Time")),
    finalDepthM: asNumber(labelled(left, "Final Depth")),
    cementPlugDensity: asNumber(labelled(left, "Cement plug density")),
    gelCementDensity: asNumber(labelled(left, "Gel Cement density")),
    headCementDensity: asNumber(labelled(left, "Head Cement density")),
    circulationVolumeM3: asNumber(labelled(left, "Circulation Volume")),
    waterQualityAfterCirculation:
      asText(labelled(left, "Water quality after circulation")) ?? "",
    deviationScreenM: asNumber(labelled(right, "Deviation Screen")),
    loggingPhase4Date: asDateTime(labelled(left, "Logging Phase 4 Date", "Logging Phase 4")),
    loggingPhase4Spr: asNumber(labelled(left, "SPR")),
    loggingPhase4Dll3: asNumber(labelled(left, "DLL3")),
    developments,
  };
}

/** Reads every sheet this importer understands. */
export function parseMasterfile(workbook: WorkbookGrid): ParsedMasterfile {
  const sheetsFound: string[] = [];
  const sheetsMissing: string[] = [];

  const sheet = (name: string): SheetGrid | null => {
    const grid = workbook[name];

    if (grid && grid.length > 0) {
      sheetsFound.push(name);
      return grid;
    }

    sheetsMissing.push(name);
    return null;
  };

  const generalInfoGrid = sheet(SHEET.generalInfo);
  const tubingGrid = sheet(SHEET.tubing);
  const caliperGrid = sheet(SHEET.caliper);
  const logGrid = sheet(SHEET.logCompletion);
  const inputGrid = sheet(SHEET.inputReport);

  const generalInfo = generalInfoGrid
    ? parseGeneralInfo(generalInfoGrid)
    : null;

  return {
    version: generalInfoGrid ? asText(cellRef(generalInfoGrid, "D1")) : null,
    holeId: normaliseHoleId(generalInfo?.holeId ?? null),
    projectId: normaliseHoleId(generalInfo?.projectId ?? null),
    sheetsFound,
    sheetsMissing,
    generalInfo,
    tubing: tubingGrid ? parseTubing(tubingGrid) : null,
    caliper: caliperGrid ? parseCaliper(caliperGrid) : null,
    logCompletion: logGrid ? parseLogCompletion(logGrid) : null,
    inputReport: inputGrid ? parseInputReport(inputGrid) : null,
  };
}
