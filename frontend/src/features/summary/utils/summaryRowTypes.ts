// The shapes the Summary sheet works in: what the loader gathers for
// one hole, the reference lists it resolves ids against, and the row
// buildSummaryRow folds them into.

import type {
  CompletionPhase,
  Diameter,
  Drillhole,
  KeyValuePair,
  Project,
  TubingSize,
} from "#shared/types/common.types.ts";

import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import type { TubingInstructionModel } from "#features/tubing-instruction/types.ts";
import type { CompletionInstructionModel } from "#features/completion-instruction/types.ts";
import type { InputReportModel } from "#features/input-report/types.ts";
import type { LogCompletionModel } from "#features/log-completion/types.ts";
import type { CaliperLogModel } from "#features/caliper/types.ts";

/** Everything the loader gathers for one hole. Any sheet may be absent. */
export type SummarySources = {
  project: Project;
  hole: Drillhole;

  generalInfo: GeneralInfo | null;
  tubing: TubingInstructionModel | null;
  completion: CompletionInstructionModel | null;
  inputReport: InputReportModel | null;
  logCompletion: LogCompletionModel | null;
  caliper: CaliperLogModel | null;
};

/** The reference lists needed to turn stored ids into names and sizes. */
export type SummaryReference = {
  rigs: KeyValuePair[];
  subcontractors: KeyValuePair[];
  suppliers: KeyValuePair[];
  screenMaterials: KeyValuePair[];
  gravelSizes: KeyValuePair[];
  clayPlugTypes: KeyValuePair[];
  completionPhases: CompletionPhase[];
  diameters: Diameter[];
  tubingSizes: TubingSize[];
};

/**
 * One filling material's block. The workbook repeats a subset of these
 * columns for each of the five materials - gravel has no curing column,
 * head cement has no time column, and only the cements carry a density
 * - so every field is here and the column list picks what each group
 * actually shows.
 */
export type SummaryFilling = {
  /** Product name, where the record names one. */
  type: string | null;
  /** What the hole should have taken, at bit gauge. */
  theoreticalKg: number | null;
  /** What the hole should have taken, measured by the caliper. */
  caliperKg: number | null;
  /** What was actually logged in. */
  usedKg: number | null;
  /** As mixed, for the cements. */
  density: number | null;
  /**
   * Zone thickness in metres. For gravel this is the pack's rise above
   * the top of the screen, which is the workbook's "Above Screens".
   */
  thicknessM: number | null;
  /** Hours spent placing it. */
  timeH: number | null;
  /** Hours of the standby that follows - swelling, or cement setting. */
  curingH: number | null;
};

export type SummaryRow = {
  /** Position in the listing, 1 based. The workbook's drilling sequence. */
  sequence: number;

  projectId: string;
  wellId: string;
  type: string | null;
  purpose: string | null;

  // Drilling -------------------------------------------------------------
  startDateTime: string | null;
  endDateTime: string | null;
  durationDays: number | null;
  driller: string | null;
  rig: string | null;
  projectDepthM: number | null;
  finalDepthM: number | null;
  hasCore: boolean | null;
  /** Fraction, not percent. Nothing records this yet. */
  coreRecovery: number | null;
  /** Fraction, not percent. */
  finalDeviation: number | null;

  theoreticalHoleVolumeL: number | null;
  caliperHoleVolumeL: number | null;
  /** Caliper over theoretical, as a fraction. The workbook's "%". */
  holeVolumeExcess: number | null;

  // Casing and screen ----------------------------------------------------
  casingDepthM: number | null;
  casingDn: number | null;
  casingType: string | null;
  crossoverTopM: number | null;
  screenType: string | null;
  /** The workbook's "Setller (m)", written as "top-bottom". */
  settler: string | null;
  annularVolumeM3: number | null;
  casingTimeH: number | null;
  injectionRodsTimeH: number | null;
  loggingPhase2H: number | null;

  // Filling --------------------------------------------------------------
  gravel: SummaryFilling;
  clayPlug: SummaryFilling;
  cementPlug: SummaryFilling;
  gelCement: SummaryFilling;
  headCement: SummaryFilling;

  // Circulation ----------------------------------------------------------
  circulationTimeH: number | null;
  circulationVolumeM3: number | null;
  /** Circulated volume as a multiple of the hole's own volume. */
  circulationWellVolumes: number | null;
  circulationWaterQuality: string | null;

  // Development ----------------------------------------------------------
  developmentDate: string | null;
  pressureBar: number | null;
  airPipeDepthM: number | null;
  flowRateM3h: number | null;
  developmentDurationH: number | null;
  waterQuality: string | null;
  ecMsCm: number | null;
  ph: number | null;
  decanterM: number | null;

  // Logging phase 4 ------------------------------------------------------
  // Recorded on the Input Report, which is where the post-completion
  // logging run belongs alongside the development runs.
  loggingPhase4Date: string | null;
  loggingPhase4Spr: number | null;
  loggingPhase4Dll3: number | null;

  /**
   * Whether the hole and casing diameters needed for the Theoretical
   * columns were both available. False means every Theoretical figure
   * on this row is blank for want of a diameter, not for want of work.
   */
  hasAnnulusGeometry: boolean;

  /**
   * Which sheets were found. The page greys a row that is mostly empty
   * rather than letting it read as a well with no data recorded.
   */
  present: {
    generalInfo: boolean;
    tubing: boolean;
    completion: boolean;
    inputReport: boolean;
    logCompletion: boolean;
    caliper: boolean;
  };
};
