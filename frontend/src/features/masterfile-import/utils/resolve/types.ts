// The shapes the masterfile resolver reads and produces.

import type {
  CompletionPhase,
  Drillhole,
  KeyValuePair,
  Project,
} from "#shared/types/common.types.ts";

import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import type { TubingInstructionModel } from "#features/tubing-instruction/types.ts";
import type { InputReportModel } from "#features/input-report/types.ts";
import type { LogCompletionModel } from "#features/log-completion/types.ts";
import type { CaliperLogModel } from "#features/caliper/types.ts";

export type IssueSeverity = "blocker" | "warning" | "note";

export type ImportIssue = {
  /**
   * Stable identity for this lookup, used to key a correction.
   *
   * It names the field rather than the row, so a phase mistyped in
   * twelve log rows is corrected once and all twelve follow.
   */
  key: string;
  severity: IssueSeverity;
  /** Which sheet it came from, for grouping on screen. */
  sheet: string;
  /** The field as the user knows it. */
  field: string;
  /** What the workbook said, where there was a value. */
  value?: string;
  message: string;
  /**
   * What the user may pick instead. Present on every lookup that can
   * be corrected; absent on issues with nothing to choose from, such
   * as a missing sheet.
   */
  options?: NamedRow[];
  /** The id in effect now, whether matched or chosen. */
  resolvedId?: string;
  /** True once the user has chosen this value themselves. */
  corrected?: boolean;
};

/**
 * Corrections the user has made, keyed by `ImportIssue.key`.
 *
 * An empty string means "leave this field empty" - a deliberate
 * choice, distinct from never having answered.
 */
export type ImportOverrides = Record<string, string>;

export type ResolvedMasterfile = {
  holeId: string | null;
  project: Project | null;
  hole: Drillhole | null;

  generalInfo: GeneralInfo | null;
  tubing: TubingInstructionModel | null;
  caliper: CaliperLogModel | null;
  logCompletion: LogCompletionModel | null;
  inputReport: InputReportModel | null;

  issues: ImportIssue[];
  /** True when nothing blocks the import. Warnings do not block. */
  canImport: boolean;
};

export type NamedRow = { id: string; name: string };

export type MasterfileReference = {
  clients: KeyValuePair[];
  subContractors: KeyValuePair[];
  suppliers: KeyValuePair[];
  employees: KeyValuePair[];
  rigs: KeyValuePair[];
  screenMaterials: KeyValuePair[];
  gravelSizes: KeyValuePair[];
  clayPlugTypes: KeyValuePair[];
  threadTypes: KeyValuePair[];
  diameters: { id: string; value: string; unit?: string; type?: string }[];
  casingEquipments: { id: string; nameEn: string; category?: string }[];
  completionPhases: CompletionPhase[];
};
