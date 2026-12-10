/**
 * Every derivation behind the Completion Report and Final Report pages.
 *
 * Neither of those sheets has a single input cell - every value is a SUMIFS,
 * MINIFS or MAXIFS over the completion log, or a reference into the tubing /
 * completion instruction or the input report. So they are views, and this
 * module is the formula layer they read through. Nothing here is persisted.
 *
 * The one structural rule to keep in mind: a log entry stores only its start
 * time, and ends when the next entry begins (the sheet's `To` column reads
 * `=F(next row)`). Order is therefore load-bearing, and every duration below
 * is derived from consecutive pairs rather than from a stored end time.
 */

import type {
  CompletionPhase,
  CompletionPhaseCategory,
} from "#shared/types/common.types.ts";

import type {
  DerivedLogCompletionEntry,
  DerivedLogCompletionRod,
  LogCompletionEntry,
  LogCompletionRod,
} from "../types/logCompletion.types";

const MILLISECONDS_PER_HOUR = 1000 * 60 * 60;

function toDate(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function hoursBetween(
  from: string | null | undefined,
  to: string | null | undefined,
): number | null {
  const start = toDate(from);
  const end = toDate(to);

  if (!start || !end) {
    return null;
  }

  return (end.getTime() - start.getTime()) / MILLISECONDS_PER_HOUR;
}

/**
 * Attaches each entry's end time and duration.
 *
 * The last entry has no successor and so no end time. The sheet has the same
 * gap - its final `To` cell is empty - so this is faithful rather than a
 * missing case.
 */
export function deriveEntries(
  entries: LogCompletionEntry[],
): DerivedLogCompletionEntry[] {
  return entries.map((entry, index) => {
    const next = entries[index + 1];
    const toDateTime = next?.fromDateTime ?? null;

    return {
      ...entry,
      toDateTime,
      durationHours: hoursBetween(entry.fromDateTime, toDateTime),
    };
  });
}

/** Attaches the running total that the sheet shows as "L Total". */
export function deriveRods(
  rods: LogCompletionRod[],
): DerivedLogCompletionRod[] {
  let runningTotal = 0;

  return rods.map((rod) => {
    runningTotal += rod.length ?? 0;

    return { ...rod, totalLength: runningTotal };
  });
}

// ---------------------------------------------------------------------------
// Per-phase aggregates. On the sheet these are 17 near-identical SUMPRODUCT
// and SUMIFS formulas; here they are one lookup each.
// ---------------------------------------------------------------------------

function entriesForPhase(
  entries: DerivedLogCompletionEntry[],
  phaseId: string | null,
): DerivedLogCompletionEntry[] {
  if (!phaseId) {
    return [];
  }

  return entries.filter((entry) => entry.phaseId === phaseId);
}

function sum(values: (number | null | undefined)[]): number {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

/** Total hours spent in a phase. The sheet's 24*SUMPRODUCT(...) formula. */
export function hoursByPhase(
  entries: DerivedLogCompletionEntry[],
  phaseId: string | null,
): number {
  return sum(entriesForPhase(entries, phaseId).map((e) => e.durationHours));
}

export function bagsByPhase(
  entries: DerivedLogCompletionEntry[],
  phaseId: string | null,
): number {
  return sum(entriesForPhase(entries, phaseId).map((e) => e.bags));
}

export function weightByPhase(
  entries: DerivedLogCompletionEntry[],
  phaseId: string | null,
): number {
  return sum(entriesForPhase(entries, phaseId).map((e) => e.weightKg));
}

/** Earliest start across a phase. The sheet's MINIFS over the `From` column. */
export function firstTimeOfPhase(
  entries: DerivedLogCompletionEntry[],
  phaseId: string | null,
): string | null {
  const times = entriesForPhase(entries, phaseId)
    .map((entry) => entry.fromDateTime)
    .filter((value): value is string => Boolean(value))
    .sort();

  return times[0] ?? null;
}

/** Latest end across a phase. The sheet's MAXIFS over the `To` column. */
export function lastTimeOfPhase(
  entries: DerivedLogCompletionEntry[],
  phaseId: string | null,
): string | null {
  const times = entriesForPhase(entries, phaseId)
    .map((entry) => entry.toDateTime)
    .filter((value): value is string => Boolean(value))
    .sort();

  return times[times.length - 1] ?? null;
}

/**
 * Shallowest top depth reached during a phase - the sheet's "Manual" column.
 *
 * Rows that never had a depth typed are skipped rather than counted as zero.
 * MINIFS ignores blanks, and treating a blank as 0 would report the surface
 * as the top of the gravel pack.
 */
export function minTopDepthOfPhase(
  entries: DerivedLogCompletionEntry[],
  phaseId: string | null,
): number | null {
  const depths = entriesForPhase(entries, phaseId)
    .map((entry) => entry.depthTop)
    .filter(
      (value): value is number => value !== null && Number.isFinite(value),
    );

  return depths.length > 0 ? Math.min(...depths) : null;
}

// ---------------------------------------------------------------------------
// Category roll-ups
// ---------------------------------------------------------------------------

export function phasesOfCategory(
  phases: CompletionPhase[],
  category: CompletionPhaseCategory,
): CompletionPhase[] {
  return phases.filter((phase) => phase.category === category);
}

/** Hours per phase for a whole category, in the phases' display order. */
export function hoursByCategory(
  entries: DerivedLogCompletionEntry[],
  phases: CompletionPhase[],
  category: CompletionPhaseCategory,
): { phase: CompletionPhase; hours: number }[] {
  return phasesOfCategory(phases, category).map((phase) => ({
    phase,
    hours: hoursByPhase(entries, phase.id),
  }));
}

export function totalHoursByCategory(
  entries: DerivedLogCompletionEntry[],
  phases: CompletionPhase[],
  category: CompletionPhaseCategory,
): number {
  return sum(
    hoursByCategory(entries, phases, category).map((item) => item.hours),
  );
}

export function findPhaseByName(
  phases: CompletionPhase[],
  name: string,
): CompletionPhase | null {
  return phases.find((phase) => phase.name === name) ?? null;
}

/**
 * Weight a row should carry, given its bag count and phase.
 *
 * Only ever used to pre-fill the field. The stored value wins, because the
 * sheet has rows that override the multiplier by hand and part bags happen.
 */
export function expectedWeightKg(
  bags: number | null,
  phase: CompletionPhase | null,
): number | null {
  if (bags === null || !phase?.kgPerBag) {
    return null;
  }

  return bags * phase.kgPerBag;
}

// ---------------------------------------------------------------------------
// Final report: volume and bulk density
// ---------------------------------------------------------------------------

/**
 * Litres a filling occupies, from its weight and bulk density in kg/m3.
 * The sheet's `=S17*1000/density`.
 */
export function volumeLitres(
  weightKg: number | null,
  densityKgPerM3: number | null,
): number | null {
  if (weightKg === null || !densityKgPerM3) {
    return null;
  }

  return (weightKg * 1000) / densityKgPerM3;
}

/**
 * Realised volume over the caliper volume for the same interval - how much
 * more material went in than the hole should have taken. The sheet's
 * `=S16/'99_Reference_Tables'!H44`.
 */
export function bulkDensity(
  realisedVolumeLitres: number | null,
  caliperVolumeLitres: number | null,
): number | null {
  if (realisedVolumeLitres === null || !caliperVolumeLitres) {
    return null;
  }

  return realisedVolumeLitres / caliperVolumeLitres;
}

/** Thickness of a zone, guarding against a half-entered pair of depths. */
export function thickness(
  topM: number | null,
  bottomM: number | null,
): number | null {
  if (topM === null || bottomM === null) {
    return null;
  }

  return bottomM - topM;
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export function formatHours(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "-";
  }

  return value.toFixed(2);
}

export function formatNumber(
  value: number | null | undefined,
  decimals = 2,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "-";
  }

  return value.toFixed(decimals);
}

export function formatDateTime(value: string | null | undefined): string {
  const date = toDate(value);

  if (!date) {
    return "-";
  }

  const pad = (part: number) => String(part).padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    ` ${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/** Value for a `datetime-local` input, which needs exactly "YYYY-MM-DDTHH:mm". */
export function toDateTimeLocalValue(value: string | null | undefined): string {
  const date = toDate(value);

  if (!date) {
    return "";
  }

  const pad = (part: number) => String(part).padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/** Turns a `datetime-local` value back into something the API accepts. */
export function fromDateTimeLocalValue(value: string): string | null {
  if (!value) {
    return null;
  }

  // Seconds are appended because the API column is DATETIME2(0) and the
  // input omits them.
  return value.length === 16 ? `${value}:00` : value;
}
