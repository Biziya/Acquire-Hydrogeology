/**
 * A WellCAD ID may differ from HydroWorkspace only by ONE final underscore.
 * Retain every internal character and never normalize the DB drillhole ID
 * before sending API requests. Case and surrounding whitespace follow the
 * importer's previous comparison behavior.
 */
export function normalizeWellcadIdForMatch(value: string): string {
  return value.trim().toUpperCase().replace(/_$/, "");
}

export function wellcadIdsMatch(
  wclWellId: string | null | undefined,
  hydroDrillholeId: string | null | undefined,
): boolean {
  if (!wclWellId || !hydroDrillholeId) return false;
  const wcl = normalizeWellcadIdForMatch(wclWellId);
  const hydro = normalizeWellcadIdForMatch(hydroDrillholeId);
  return wcl.length > 0 && wcl === hydro;
}
