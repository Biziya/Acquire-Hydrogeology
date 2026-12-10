/*
 * The numeric fields are nullable because "not entered" and "zero" are
 * different readings. They used to be plain `number` with a `?? 0` in
 * the mapper, so a blank DN, OD or slot printed as 0 on the sheet
 * (TC-TUB-205, TC-TUB-208, TC-TUB-217).
 */
export interface TubingInstructionTopInfo {
  description: string;

  diameterDn: number | null;
  diameterOd: number | null;
  /** Lower casing diameter, used in the printed summary when a reducer exists. */
  lowerDiameterDn?: number | null;
  lowerDiameterOd?: number | null;

  temperatureControl: number | null;
  screenMaterial: string;
  screenSlotMm: number | null;
  gravelSizeMm: string;

  centralizerCount?: number | null;
  threadType?: string;

  rig?: string;
}

/**
 * One casing / screen segment of a tubing string.
 *
 * Keyed by drill hole, not by instruction: the same set of intervals is
 * surfaced under both the tubing instruction and the completion instruction,
 * which is why there is no `tubingInstructionId` here.
 */
export interface TubingInterval {
  id: string;
  drillHoleId: string;

  sequence: number;

  length: number;
  diameter: number | null;
  totalLength: number | null;

  /** Id of the `CasingEquipment` fitted over this interval. */
  tubeTypeId: string | null;
  hasCentralizer: boolean;
  /** NULL for legacy records that have a centralizer but no known position. */
  centralizerPosition?: "upper" | "middle" | "lower" | null;
}

export interface TubingDiagramState {
  groundLevelDepth: number | null;
  tubingTopDepth: number | null;
  tubingBottomDepth: number | null;
  screenTopDepth: number | null;
  screenBottomDepth: number | null;
  gravelTopDepth: number | null;
  gravelBottomDepth: number | null;
  totalDepth: number | null;
  waterLevelDepth?: number | null;
}

export interface TubingInstruction {
  id: string;
  drillHoleId: string;

  description: string;

  diameterDn: number | null;
  diameterOd: number | null;

  temperatureControl: number | null;
  screenMaterial: string | null;
  screenSlotMm: number | null;
  gravelSizeMm: string | null;

  groundLevelDepth: number | null;
  tubingTopDepth: number | null;
  tubingBottomDepth: number | null;
  screenTopDepth: number | null;
  screenBottomDepth: number | null;
  gravelTopDepth: number | null;
  gravelBottomDepth: number | null;
  totalDepth: number | null;
  waterLevelDepth: number | null;

  intervals: TubingInterval[];
}

export interface TubingInstructionReportModel {
  projectNo: string;
  wellNo: string;

  coordX: string;
  coordY: string;
  coordZ: string;

  subContractor: string;

  topInfo: TubingInstructionTopInfo;
  diagram: TubingDiagramState;
  intervals: TubingInterval[];

  createdDate: string;
  hydrogeologist: string;
  supervisor: string;
}

export interface TubingInstructionModel {
  id: string;
  drillHoleId: string;

  description: string;

  diameterDn: number | null;
  diameterOd: number | null;
  temperatureControl: number | null;
  screenMaterial: string | null;
  centralizerCount: number | null;

  groundLevelDepth: number | null;
  tubingTopDepth: number | null;
  tubingBottomDepth: number | null;
  screenTopDepth: number | null;
  screenBottomDepth: number | null;
  gravelTopDepth: number | null;
  gravelBottomDepth: number | null;
  totalDepth: number | null;
  waterLevelDepth: number | null;

  createdDate: string;
  /** UTC timestamp of the most recent successful save; absent for older records. */
  modifiedDate?: string | null;

  intervals: TubingInterval[];
}

export interface SaveTubingInstructionRequest {
  id?: string;
  drillHoleId: string;

  description: string;

  diameterDn: number | null;
  diameterOd: number | null;
  temperatureControl: number | null;
  screenMaterial: string;
  centralizerCount: number | null;

  groundLevelDepth: number | null;
  tubingTopDepth: number | null;
  tubingBottomDepth: number | null;
  screenTopDepth: number | null;
  screenBottomDepth: number | null;
  gravelTopDepth: number | null;
  gravelBottomDepth: number | null;
  totalDepth: number | null;
  waterLevelDepth: number | null;

  intervals: SaveTubingIntervalRequest[];
}

export interface SaveTubingIntervalRequest {
  id?: string;

  sequence: number;

  length: number;
  diameter: number | null;
  totalLength: number | null;

  tubeTypeId: string | null;
  hasCentralizer: boolean;
  /** NULL for legacy records that have a centralizer but no known position. */
  centralizerPosition?: "upper" | "middle" | "lower" | null;
}
