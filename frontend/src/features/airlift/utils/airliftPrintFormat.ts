import { formatAirliftNumber } from "./airliftCalculations.ts";

/** Cell formatters for the printed Airlift sheet. */
export function text(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  return String(value);
}

export function depth(value: number | null): string {
  return value === null ? "" : formatAirliftNumber(value, 2);
}

export function formatSheetDate(value: string | null | undefined): string {
  if (!value) return "";

  // Handle both ISO dates and SQL Server-style dates without timezone shifts.
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;

  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(value);
  if (us) return `${us[2].padStart(2, "0")}/${us[1].padStart(2, "0")}/${us[3]}`;

  return value;
}
