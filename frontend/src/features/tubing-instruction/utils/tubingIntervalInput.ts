import type { resolveTubeShape } from "#features/well-diagram/utils/casingEquipment.ts";

export function parseOptionalNumber(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * A tubing length, which must be a real length of pipe.
 *
 * This accepted any finite number, so 0 and negative values passed
 * straight through: a zero-length interval contributes nothing to the
 * string but still occupies a row and is counted in the totals, and a
 * negative one shortens the string it is supposed to extend. The
 * previous value is kept instead, so the field can never hold a length
 * that is not a length.
 */
export function parseRequiredNumber(value: string, fallback: number): number {
  if (value.trim() === "") {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

export function formatValue(value: number | null | undefined) {
  return value === undefined || value === null ? "?" : value.toString();
}

/** Keep interval cards visually aligned with the tubing diagram equipment types. */
export function intervalCardColors(shape: ReturnType<typeof resolveTubeShape>) {
  switch (shape) {
    case "screen":
      return {
        card: "border-sky-300 bg-sky-50",
        header: "border-sky-200 bg-sky-100",
      };
    case "wideCasing":
      return {
        card: "border-amber-300 bg-amber-50",
        header: "border-amber-200 bg-amber-100",
      };
    case "headCap":
      return {
        card: "border-violet-300 bg-violet-50",
        header: "border-violet-200 bg-violet-100",
      };
    case "bottomCap":
      return {
        card: "border-rose-300 bg-rose-50",
        header: "border-rose-200 bg-rose-100",
      };
    case "casing":
      return {
        card: "border-slate-300 bg-slate-50",
        header: "border-slate-200 bg-slate-100",
      };
    default:
      return {
        card: "border-slate-200 bg-slate-50",
        header: "border-slate-200 bg-white",
      };
  }
}
