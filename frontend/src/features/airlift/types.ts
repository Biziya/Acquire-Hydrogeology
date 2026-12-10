export type AirliftStepKind = "start" | "stop";

/**
 * One row of the development table.
 *
 * The sheet stores only the starting hour of each row; the "to" hour shown on
 * screen is the starting hour of the next row (Excel: D36 = C38).
 */
export type AirliftStep = {
  id: string;
  airliftReportId: string;

  /** Position of the row on the paper sheet, 1 based. */
  sequence: number;

  kind: AirliftStepKind;
  label: string;

  fromTime: string;

  pressureBar: number | null;
  /** Development measurements */
  ph?: number | null;
  ecMsCm?: number | null;
  temperatureC?: number | null;

  /** Time (min) */
  timeMinutes: number | null;

  /** Q m3/h */
  /** Water flow rate (m³/h), used for the water volume calculation. */
  flowRateM3h: number | null;

  /** Optional air flow measurement (m³/h), separate from water flow. */
  airFlowRateM3h?: number | null;

  waterQuality: string;
  sampleNumber: string;
  observation: string;
};

export type AirliftPipeRole = "casing" | "screen";

export type AirliftPipe = {
  role: AirliftPipeRole;
  type: string;
  insideDiameterMm: number | null;
};

export type AirliftColumnKind = "air" | "water";

export type AirliftColumn = {
  kind: AirliftColumnKind;
  isUsed: boolean;
  type: string;
  diameterMm: number | null;
  depthM: number | null;
};

export type AirliftHeader = {
  airliftTypeId: "SINGLE" | "DOUBLE";

  date: string;
  wellId: string;

  /** Height of the casing above ground level. */
  stickUpM: number | null;

  staticLevelBeforeM: number | null;
  staticLevelAfterM: number | null;

  screenTopM: number | null;
  screenBottomM: number | null;

  theoreticalDepthM: number | null;

  holeDepthBeforeM: number | null;
  holeDepthAfterM: number | null;

  casing: AirliftPipe;
  screen: AirliftPipe;

  airColumn: AirliftColumn;
  waterColumn: AirliftColumn;

  compressorType: string;
};

export type AirliftReception = {
  finalDepthM: number | null;
  receptionFlowRateM3h: number | null;
  waterQuality: string;
  sprAfterDevelopment: string | null;

  supervisor: string;
  supervisorId?: number | null;
  compressorOperator: string;
  hydrogeologist: string;
  hydrogeologistId?: number | null;
};

/** The payload exchanged with the API. */
export type AirliftReportModel = {
  id: string;
  drillHoleId: string;

  header: AirliftHeader;
  steps: AirliftStep[];
  reception: AirliftReception;
};

export type AirliftTotals = {
  totalVolumeL: number;
  totalTimeMinutes: number;
  totalTimeHours: number;
};

/** Minimal record shown in the session picker (not an official completion status). */
export type AirliftReportSummary = {
  id: string;
  drillHoleId: string;
  headerDate: string;
  createdDate: string;
  modifiedDate: string | null;
};
