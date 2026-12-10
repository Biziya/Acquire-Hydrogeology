import type { FillingMaterialType } from "../types/completionInstruction.types";
import type { ReferenceRow } from "#features/reference-tables/types.ts";

/** Stable business mapping agreed for the existing four filling materials. */
export const FILLING_MATERIAL_REFERENCE_IDS = {
  gravel: "GRAVEL",
  clay: "BENTONITE",
  cement: "CEMENT",
  gelCement: "GEL_CEMENT",
} as const;

export type SupportedFillingMaterialType = keyof typeof FILLING_MATERIAL_REFERENCE_IDS;
export type FillingMaterialSpec = {
  id: string;
  nameEn: string;
  nameMn: string;
  kgPerCubicMetre: number;
  kgPerBag: number;
  litresPerBag: number | null;
  litresPerBucket: number | null;
  placementMassKgPerL: number | null;
  sortOrder: number;
};
export type FillingMaterialSpecMap = Partial<Record<FillingMaterialType, FillingMaterialSpec>>;

function value(row: ReferenceRow, key: string) {
  // The generic ReferenceTable API returns database column names (PascalCase).
  // Accept camelCase too for deployments with a JSON key transformer.
  return row[key] ?? row[key.charAt(0).toLowerCase() + key.slice(1)] ?? null;
}
function num(value: string | number | null): number | null {
  if (value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function mapFillingMaterialSpecs(rows: ReferenceRow[]): FillingMaterialSpecMap {
  const result: FillingMaterialSpecMap = {};
  for (const [type, refId] of Object.entries(FILLING_MATERIAL_REFERENCE_IDS) as [SupportedFillingMaterialType, string][]) {
    const row = rows.find((r) => String(value(r, "Id") ?? "").toUpperCase() === refId);
    if (!row) continue;
    const kgPerBag = num(value(row, "KgPerBag"));
    const kgPerCubicMetre = num(value(row, "KgPerCubicMetre"));
    // No fabricated values: skip a row with missing/invalid required factors.
    if (kgPerBag === null || kgPerBag <= 0 || kgPerCubicMetre === null || kgPerCubicMetre <= 0) continue;
    result[type] = {
      id: refId,
      nameEn: String(value(row, "NameEn") ?? ""),
      nameMn: String(value(row, "NameMn") ?? ""),
      kgPerBag,
      kgPerCubicMetre,
      litresPerBag: num(value(row, "LitresPerBag")),
      litresPerBucket: num(value(row, "LitresPerBucket")),
      placementMassKgPerL: num(value(row, "PlacementMassKgPerL")),
      sortOrder: num(value(row, "SortOrder")) ?? 0,
    };
  }
  return result;
}

export const SUPPORTED_FILLING_MATERIALS = Object.keys(FILLING_MATERIAL_REFERENCE_IDS) as SupportedFillingMaterialType[];
