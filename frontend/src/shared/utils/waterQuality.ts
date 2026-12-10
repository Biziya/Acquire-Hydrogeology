/** Canonical values persisted by the water-quality selection fields. */
export const WATER_QUALITY_OPTIONS = [
  "Clear",
  "Slightly Turbid",
  "Turbid",
  "Very Turbid",
  "Muddy",
] as const;

/** Keep legacy free-text values visible until the user chooses a listed value. */
export function isLegacyWaterQuality(value: string): boolean {
  return value !== "" && !WATER_QUALITY_OPTIONS.some((option) => option === value);
}
