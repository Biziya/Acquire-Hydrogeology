import { getOrNull, post } from "#shared/api/base.ts";
import type { WellcadFieldKey } from "../utils/wellcad/parseWellcadWcl";

export interface SavedWellcadFields {
  drillHoleId: string;
  sourceWellId: string;
  sourceFileName: string;
  importedAtUtc: string;
  fields: Partial<Record<WellcadFieldKey, number>>;
  inputReportUpdated: boolean;
}

/** WellCAD measurements remain available even before an Input Report exists. */
export async function fetchSavedWellcadFields(
  drillHoleId: string,
): Promise<SavedWellcadFields | null> {
  return getOrNull<SavedWellcadFields>(
    `/WellcadImport/GetSavedWellcadFields/${encodeURIComponent(drillHoleId)}`,
  );
}

/** Selected measurements are saved in their own table, with optional existing-report update. */
export async function saveWellcadFields(
  drillHoleId: string,
  sourceWellId: string,
  sourceFileName: string,
  fields: Partial<Record<WellcadFieldKey, number>>,
): Promise<SavedWellcadFields> {
  return post<SavedWellcadFields>("/WellcadImport/SaveSelectedFields", {
    drillHoleId,
    sourceWellId,
    sourceFileName,
    fields,
  });
}
