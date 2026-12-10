import type { Locale } from "#shared/i18n/locales.ts";

const messages = {
  en: {
    cement: "Cement", clay: "Clay", gravel: "Gravel", gelCement: "Gel cement",
    project: "Project", realised: "Realised", theoretical: "Theoretical", caliper: "Caliper",
    volume: "Volume (l)", weight: "Weight (kg)", bulkDensity: "Bulk density",
    gravelSize: "Gravel size (mm)", date: "Date", hydrogeologist: "Hydrogeologist", supervisor: "Supervisor",
    finalDepth: "Final depth (m)", drilled: "Drilled", upper: "Upper casing (OD)",
    lower: "Lower casing (OD)", tubingScreen: "Tubing & Screen", finalFilling: "Final Filling Report",
  },
  mn: {
    cement: "Цемент", clay: "Шавар", gravel: "Хайрга", gelCement: "Шингэн цемент",
    project: "Төлөвлөсөн", realised: "Бодит", theoretical: "Төлөвлөсөн", caliper: "Каротаж",
    volume: "Эзлэхүүн (л)", weight: "Жин (кг)", bulkDensity: "Бөөн нягтрал",
    gravelSize: "Хайрганы хэмжээ (мм)", date: "Огноо", hydrogeologist: "Гидрогеолог", supervisor: "Ахлагч",
    finalDepth: "Эцсийн гүн (м)", drilled: "Өрөмдсөн", upper: "Дээд хоолой (OD)",
    lower: "Доод хоолой (OD)", tubingScreen: "Хоолой ба шүүр", finalFilling: "Сүүлийн тоноглолын мэдээ",
  },
  fr: {
    cement: "Ciment", clay: "Argile", gravel: "Gravier", gelCement: "Ciment gel",
    project: "Prévisionnel", realised: "Réalisé", theoretical: "Théorique", caliper: "Caliper",
    volume: "Volume (l)", weight: "Poids (kg)", bulkDensity: "Densité apparente",
    gravelSize: "Granulométrie (mm)", date: "Date", hydrogeologist: "Hydrogéologue", supervisor: "Superviseur",
    finalDepth: "Profondeur finale (m)", drilled: "Forage", upper: "Tubage supérieur (OD)",
    lower: "Tubage inférieur (OD)", tubingScreen: "Tubage et crépine", finalFilling: "Rapport final d'équipement",
  },
} as const;

export function finalReportText(locale: Locale) { return messages[locale]; }

export function finalZoneName(locale: Locale, zoneKey: string | undefined, fallback: string): string {
  const names = finalReportText(locale);
  const base = zoneKey === "headCement" || zoneKey === "cementPlug" ? names.cement
    : zoneKey === "gelCement" ? names.gelCement
    : zoneKey === "clay" ? names.clay
    : zoneKey === "gravel" ? names.gravel : fallback;
  const density = fallback.match(/\bd\d+(?:\.\d+)?\b/i)?.[0];
  return density ? `${base} ${density}` : base;
}
