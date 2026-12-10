import type { InputReportModel } from "../../types/inputReport.types";
import type { SavedWellcadFields } from "#features/wellcad-import/api.ts";

/**
 * Only hydrate empty depth fields in a new Input Report draft. Never replace
 * values entered by the user or touch development / other report sections.
 */
export function mergeSavedWellcadIntoDraft(
  draft: InputReportModel,
  saved: SavedWellcadFields,
): InputReportModel {
  if (draft.drillHoleId !== saved.drillHoleId) return draft;
  const keys = [
    "topScreenRealisedM", "bottomScreenRealisedM", "finalDepthM",
    "cementPlugTopM", "clayPlugTopM", "gravelTopM",
  ] as const;
  const next = { ...draft };
  for (const key of keys) {
    const value = saved.fields[key];
    if (next[key] == null && typeof value === "number" && Number.isFinite(value)) {
      next[key] = value;
    }
  }
  return next;
}
