// src/utils/format.ts
//
// One place for every "how does a value reach the screen" decision.
//
// Before this file each page formatted its own numbers, so the same
// coordinate read 421,171.50 on General Info and 421171.5 on all four
// instruction sheets (TC-GEN-202, TC-DRIL-202, TC-REAM-202, TC-TUB-202,
// TC-COM-202). Blank values were just as inconsistent: several sheets
// printed a missing depth as 0, which reads as "the surface" rather than
// as "not entered" (TC-TUB-205, TC-TUB-208, TC-TUB-217, TC-COM-217).
//
// The rule everywhere: a value that is absent renders as the EMPTY dash,
// never as 0, "undefined", "null" or "NaN".

export const EMPTY = "-";

/** Anything the API might hand us where a number is expected. */
type MaybeNumber = number | string | null | undefined;

/**
 * True when a value carries no information. `0` is deliberately NOT
 * blank: a depth of 0 m is the ground surface and is a real reading.
 */
export function isBlank(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (typeof value === "number") return !Number.isFinite(value);
  return false;
}

/** Parses an API value into a finite number, or null when it isn't one. */
export function toNumber(value: MaybeNumber): number | null {
  if (value === null || value === undefined) return null;

  if (typeof value === "number") {
    return Number.isFinite(value) ? normaliseZero(value) : null;
  }

  const trimmed = value.trim();
  if (trimmed === "") return null;

  /*
   * Group separators are stripped first. Some values arrive already
   * formatted - HG_REF_CoordinateSystem stores X as "421,171.50" - and
   * Number("421,171.50") is NaN, so X and Y printed as a dash while Z,
   * stored as plain "710.64", came through.
   *
   * Commas are separators, not decimal marks: every stored value in this
   * database is written the en-GB way.
   */
  const withoutGrouping = trimmed.replace(/[,\s\u00a0\u202f]/g, "");
  if (withoutGrouping === "") return null;

  const parsed = Number(withoutGrouping);
  return Number.isFinite(parsed) ? normaliseZero(parsed) : null;
}

/**
 * Turns -0 into 0. A depth of exactly zero reached the sheet as
 * "-0.00 m", which reads as bad data rather than as ground level.
 */
function normaliseZero(value: number): number {
  return value === 0 ? 0 : value;
}

type NumberOptions = {
  /** Fixed decimal places. Omit to keep whatever the value has. */
  decimals?: number;
  /** Thousands separators. On by default. */
  grouping?: boolean;
  /** What to show when the value is blank. */
  fallback?: string;
};

/**
 * The single number formatter. Uses en-GB so the group separator is a
 * comma and the decimal mark a point, matching the reports and the
 * master workbook regardless of the browser's own locale.
 */
export function formatNumber(
  value: MaybeNumber,
  { decimals, grouping = true, fallback = EMPTY }: NumberOptions = {},
): string {
  const parsed = toNumber(value);
  if (parsed === null) return fallback;

  const formatted = parsed.toLocaleString("en-GB", {
    useGrouping: grouping,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals ?? 20,
  });

  /*
   * A value such as -0.001 rounds to "-0.00" at two decimals, and a
   * minus sign on a zero reads as bad data rather than as rounding. The
   * sign goes only when nothing but zeros survived.
   */
  if (/^-[0.,]*$/.test(formatted)) return formatted.slice(1);

  return formatted;
}

/**
 * A coordinate: grouped, two decimals. 421171.5 -> "421,171.50".
 * (TC-GEN-202, TC-DRIL-202, TC-REAM-202, TC-TUB-202, TC-COM-202)
 */
export function formatCoordinate(value: MaybeNumber): string {
  return formatNumber(value, { decimals: 2 });
}

/**
 * A depth or length in metres. Kept at 2 decimals for display, but see
 * formatStoredDepth for values the database holds at 3 (TC-INP-205).
 */
export function formatDepth(value: MaybeNumber, decimals = 2): string {
  return formatNumber(value, { decimals });
}

/**
 * A depth the database stores with 3 decimals. Showing 132.345 as
 * "132.34" lost a digit and looked like a rounding bug on the Input,
 * Completion and Final reports (TC-INP-205, TC-CR-402). Trailing zeros
 * are trimmed so 132.000 still reads "132.00", not "132.000".
 */
export function formatStoredDepth(value: MaybeNumber): string {
  const parsed = toNumber(value);
  if (parsed === null) return EMPTY;

  const atFullPrecision = formatNumber(parsed, { decimals: 3 });
  const atTwo = formatNumber(parsed, { decimals: 2 });

  // Keep the third decimal only when it carries information.
  return atFullPrecision.endsWith("0") ? atTwo : atFullPrecision;
}

/**
 * Appends a unit, but only to a value that exists. The Final Report
 * printed "- m" for a missing final depth, a unit on nothing
 * (TC-FR-105).
 */
export function withUnit(
  formatted: string,
  unit: string,
  fallback = EMPTY,
): string {
  if (formatted === fallback || formatted.trim() === "") return fallback;
  return `${formatted} ${unit}`;
}

/** A measurement in one step: value, decimals and unit. */
export function formatMeasurement(
  value: MaybeNumber,
  unit: string,
  decimals = 2,
): string {
  return withUnit(formatNumber(value, { decimals }), unit);
}

/**
 * Bag counts. 2.5 bags is a real quantity — half a bag of gravel — and
 * rounding it up to 3 made the Log Completion and Completion Report
 * disagree with the log that fed them (TC-LOG-507, TC-LOG-701,
 * TC-CR-302). Whole counts stay whole; part bags keep one decimal.
 */
export function formatBags(value: MaybeNumber): string {
  const parsed = toNumber(value);
  if (parsed === null) return EMPTY;

  return Number.isInteger(parsed)
    ? formatNumber(parsed, { decimals: 0 })
    : formatNumber(parsed, { decimals: 1 });
}

/* ------------------------------------------------------------------ */
/* Dates and times                                                     */
/* ------------------------------------------------------------------ */

/**
 * Splits an API timestamp without going through `new Date`, which would
 * shift the value into the browser's timezone. A sheet started at 07:00
 * in Ulaanbaatar was being dated to the previous day because the date
 * was taken in UTC (TC-AIR-202).
 */
function splitTimestamp(value: string): { date: string; time: string } | null {
  const match = value
    .trim()
    .match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(?::\d{2})?)?/);

  if (!match) return null;

  return { date: match[1], time: match[2] ?? "" };
}

/** "2026-03-05T00:00:00" -> "2026-03-05". */
export function formatDate(value: string | null | undefined): string {
  if (isBlank(value)) return EMPTY;

  const parts = splitTimestamp(value as string);
  return parts ? parts.date : EMPTY;
}

/**
 * "2026-10-08T08:00:00" -> "2026-10-08 08:00".
 * The read-only views were printing the raw API string (TC-INP-301,
 * TC-INP-505).
 */
export function formatDateTime(value: string | null | undefined): string {
  if (isBlank(value)) return EMPTY;

  const parts = splitTimestamp(value as string);
  if (!parts) return EMPTY;

  return parts.time ? `${parts.date} ${parts.time}` : parts.date;
}

/** "08:00:00" -> "08:00". Read-only runs showed seconds (TC-INP-410). */
export function formatTime(value: string | null | undefined): string {
  if (isBlank(value)) return EMPTY;

  const parts = splitTimestamp(value as string);
  if (parts?.time) return parts.time;

  const match = (value as string).trim().match(/^(\d{2}:\d{2})(?::\d{2})?$/);
  return match ? match[1] : EMPTY;
}

/**
 * The value an <input type="date"> expects. The API returns the
 * acceptance date with a time part, which the date box rejected
 * outright and showed as empty (TC-INP-602).
 */
export function toDateInputValue(value: string | null | undefined): string {
  if (isBlank(value)) return "";

  const parts = splitTimestamp(value as string);
  return parts ? parts.date : "";
}

/** The value an <input type="datetime-local"> expects. */
export function toDateTimeInputValue(value: string | null | undefined): string {
  if (isBlank(value)) return "";

  const parts = splitTimestamp(value as string);
  if (!parts) return "";

  return parts.time ? `${parts.date}T${parts.time}` : `${parts.date}T00:00`;
}

/** Today's date in the user's own timezone, not UTC (TC-AIR-202). */
export function todayLocalDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/** Local date and time, for prefilling a new sheet (TC-AIR-202). */
export function nowLocalDateTime(now: Date = new Date()): string {
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");

  return `${todayLocalDate(now)}T${hours}:${minutes}`;
}

/* ------------------------------------------------------------------ */
/* Diameters                                                           */
/* ------------------------------------------------------------------ */

/** The sixteenths a drilling size can land on, largest first. */
const SIXTEENTHS = 16;

function reduceFraction(numerator: number, denominator: number) {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(numerator, denominator);

  return { numerator: numerator / divisor, denominator: denominator / divisor };
}

/**
 * Renders a decimal drilling size the way the driller reads it:
 * 4.75 -> "4 3/4", 8.5 -> "8 1/2", 12.25 -> "12 1/4".
 *
 * The instruction sheets were printing the stored decimal while General
 * Info showed the fraction, so the same hole appeared to have two
 * different bits (TC-DRIL-204, TC-REAM-204). A value already written as
 * a fraction is passed through untouched.
 */
export function formatInchFraction(value: MaybeNumber): string {
  if (isBlank(value)) return EMPTY;

  // Already a fraction such as "4 3/4" — leave it alone.
  if (typeof value === "string" && value.includes("/")) {
    return value.trim();
  }

  const parsed = toNumber(value);
  if (parsed === null) return EMPTY;

  const sign = parsed < 0 ? "-" : "";
  const absolute = Math.abs(parsed);

  const whole = Math.floor(absolute);
  const remainder = absolute - whole;

  const sixteenths = Math.round(remainder * SIXTEENTHS);

  // Rounds up to the next whole inch, e.g. 7.99 -> 8.
  if (sixteenths === 0) return `${sign}${whole}`;
  if (sixteenths === SIXTEENTHS) return `${sign}${whole + 1}`;

  const { numerator, denominator } = reduceFraction(sixteenths, SIXTEENTHS);

  return whole === 0
    ? `${sign}${numerator}/${denominator}`
    : `${sign}${whole} ${numerator}/${denominator}`;
}

/** Inches to millimetres, 2 decimals. 4 3/4" -> "120.65". */
export function inchToMm(value: MaybeNumber): string {
  if (isBlank(value)) return EMPTY;

  let decimalInch: number | null = null;

  if (typeof value === "string" && value.includes("/")) {
    const mixed = value.trim().match(/^(\d+)\s+(\d+)\/(\d+)$/);

    if (mixed) {
      decimalInch = Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
    } else {
      const [numerator, denominator] = value.trim().split("/").map(Number);
      decimalInch =
        Number.isFinite(numerator) && denominator
          ? numerator / denominator
          : null;
    }
  } else {
    decimalInch = toNumber(value);
  }

  if (decimalInch === null) return EMPTY;

  return formatNumber(decimalInch * 25.4, { decimals: 2, grouping: false });
}

/* ------------------------------------------------------------------ */
/* Text                                                                */
/* ------------------------------------------------------------------ */

/** Any text value, with the dash for blanks (TC-GEN-209, TC-DRIL-213). */
export function formatText(value: unknown): string {
  if (isBlank(value)) return EMPTY;
  return String(value);
}

/** A name that must never fall back to an id. */
export function formatName(name: string | null | undefined): string {
  return formatText(name);
}
