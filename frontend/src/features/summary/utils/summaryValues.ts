// Small value helpers shared by the Summary row's builders.

import type { KeyValuePair } from "#shared/types/common.types.ts";

export function nameById(
  list: KeyValuePair[],
  id: string | null | undefined,
): string | null {
  if (!id) return null;

  return list.find((item) => item.id === id)?.name ?? null;
}

/** Zero folded to null, so an untouched total reads blank not "0". */
export function blankIfZero(value: number): number | null {
  return value > 0 ? value : null;
}

/** As blankIfZero, for a value that may already be null. */
export function blankIfZeroOrNull(value: number | null): number | null {
  return value !== null && value > 0 ? value : null;
}
