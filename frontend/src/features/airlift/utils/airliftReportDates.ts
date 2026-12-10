import { normaliseReport } from "./airliftCalculations.ts";

import type { AirliftReportModel } from "../types.ts";

/**
 * SQL Server can return a DATE through the legacy string model as
 * "11/13/2026 00:00:00". Native date inputs require "2026-11-13".
 * Keep date-only values in local calendar terms (no UTC conversion).
 */
export function normaliseSprDate(value: string | null | undefined): string {
  if (!value) return "";
  const raw = value.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(raw);
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?\s*(?:AM|PM)?)?$/i.exec(raw);

  const year = Number(iso?.[1] ?? us?.[3]);
  const month = Number(iso?.[2] ?? us?.[1]);
  const day = Number(iso?.[3] ?? us?.[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return raw;
  }
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() + 1 !== month ||
    candidate.getUTCDate() !== day
  ) {
    return raw;
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function normaliseAirliftReportDate(report: AirliftReportModel): AirliftReportModel {
  const normalised = normaliseReport(report);
  return {
    ...normalised,
    reception: {
      ...normalised.reception,
      sprAfterDevelopment: normaliseSprDate(normalised.reception.sprAfterDevelopment),
    },
  };
}
