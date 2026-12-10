import type { Locale } from "#shared/i18n/locales.ts";

/** Explicitly distinct air and water flow labels (no catalog replacement). */
export const AIRLIFT_FLOW_LABELS: Record<Locale, { air: string; water: string }> = {
  en: { air: "Air Flow Rate (m³/h)", water: "Water Flow Rate (m³/h)" },
  mn: { air: "Агаарын урсгал (м³/ц)", water: "Усны урсгал (м³/ц)" },
  fr: { air: "Débit d’air (m³/h)", water: "Débit d’eau (m³/h)" },
};
