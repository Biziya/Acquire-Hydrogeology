// The plain values parseMasterfile reads out of each sheet, before any
// name is turned into an id.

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
