import type { TubingInterval } from "#features/tubing-instruction/types.ts";

export type FillingMaterialType =
  | "gravel"
  | "clay"
  | "cement"
  | "gelCement"
  | "sand";

export interface FillingMaterial {
  id: string;

  materialType: FillingMaterialType;

  fromDepth: number | null;
  toDepth: number | null;

  nameMn: string;
  nameEn: string;
}

/**
 * Matches the CompletionInstruction returned by the backend API.
 */
export interface CompletionInstructionModel {
  id: string;
  drillHoleId: string;

  groundLevelDepth: number | null;
  tubingBottomDepth: number | null;

  fillingMaterials: FillingMaterial[];
}

/**
 * Complete model used by the screen and print report.
 *
 * It combines:
 * - CompletionInstructionModel
 * - TubingInstructionModel
 * - Project
 * - Drillhole
 * - GeneralInfo
 * - Reference data
 */
export interface CompletionInstructionReportModel {
  projectNo: string;
  wellNo: string;

  coordX: string;
  coordY: string;
  coordZ: string;

  contractor: string;

  topInfo: CompletionInstructionTopInfo;

  diagramState: CompletionInstructionDiagramState;

  /** Names resolved from General Info supplier IDs; not stored on each zone. */
  materialSuppliers: Partial<Record<FillingMaterialType, string>>;

  tubingIntervals: TubingInterval[];

  createdDate: string;
  hydrogeologist: string;
  supervisor: string;
}

export interface CompletionInstructionTopInfo {
  workDescription: string;

  drilledMm: number;
  drilledLm: number;

  casingMm: number | null;
  /**
   * The casing size as printed: "DN 100 (113 mm)", or "OD 113 mm"
   * where no nominal size was recorded, or "" where neither was.
   *
   * Separate from `casingMm`, which stays the outside diameter in mm
   * and drives the L/m figure and the diagram.
   */
  casingLabel: string;
  casingLm: number | null;

  rig: string;
}

export interface CompletionInstructionDiagramState {
  groundLevelDepth: number | null;
  tubingBottomDepth: number;

  fillingMaterials: FillingMaterial[];
  tubingIntervals: TubingInterval[];
}

export interface FillingMaterialMeasurement {
  volumeTheoretical: number;
  volumeCaliper: number | null;
  volumeCompletion: number | null;
  volumeMeasurementUnit: string;

  weightTheoretical: number;
  weightCaliper: number | null;
  weightCompletion: number | null;
  weightMeasurementUnit: string;

  bagTheoretical: number;
  bagCaliper: number | null;
  bagCompletion: number | null;
  bagSize: number;
  bagMeasurementUnit: string;

  materialMinSize?: number;
  materialMaxSize?: number;

  water?: number;
  waterMeasurementUnit?: string;
}
