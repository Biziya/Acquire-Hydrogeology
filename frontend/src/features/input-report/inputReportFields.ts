import type { InputReportModel } from "./types.ts";

/**
 * The depths read off the logging run, which the reports compare
 * against. Every label carries its unit: these five were the only
 * depth fields on the page without one, while Final depth (m) and
 * Deviation screen (m) beside them had it (TC-INP-202).
 */
export const WELLCAD_FIELDS: { key: keyof InputReportModel; label: string }[] = [
  { key: "cementPlugTopM", label: "Cement plug top (m)" },
  { key: "clayPlugTopM", label: "Clay plug top (m)" },
  { key: "gravelTopM", label: "Gravel top (m)" },
  { key: "topScreenRealisedM", label: "Top screen realised - logging (m)" },
  {
    key: "bottomScreenRealisedM",
    label: "Bottom screen realised - logging (m)",
  },
];

export const DENSITY_FIELDS: { key: keyof InputReportModel; label: string }[] = [
  { key: "cementPlugDensity", label: "Cement plug density" },
  { key: "gelCementDensity", label: "Gel cement density" },
  { key: "headCementDensity", label: "Head cement density" },
];

export const INVOICE_FLAGS: { key: keyof InputReportModel; label: string }[] = [
  { key: "refusalOrPenaltyCriteria", label: "Refusal or penalty criteria" },
  {
    key: "penaltyLateDailyReport",
    label: "Penalties for daily report not delivered within 24h",
  },
  {
    key: "refusalPoorSetting",
    label:
      "Refusal of well for poor gravel pack, clay plug and cementation setting (>5m)",
  },
];
