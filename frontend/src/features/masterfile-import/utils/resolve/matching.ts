// Name matching between the workbook's text and the reference tables.

import type { KeyValuePair } from "#shared/types/common.types.ts";

import type { NamedRow } from "./types.ts";

/** Lower case, no diacritics, single spaces. */
export function normaliseName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s\u00a0]+/g, " ")
    .trim();
}

/**
 * Finds a reference row by name.
 *
 * Exact first, then normalised, then a contains match in either
 * direction - the masterfile writes "Ordgeo LLC" where the reference
 * table may hold "Ordgeo", and "Stüwa" against "Stuwa". A contains
 * match that is ambiguous is treated as a miss rather than a guess.
 */
export function matchByName<T extends NamedRow>(
  rows: readonly T[],
  value: string | null | undefined,
): { row: T | null; exact: boolean } {
  if (!value) return { row: null, exact: true };

  const exact = rows.find((row) => row.name === value);
  if (exact) return { row: exact, exact: true };

  const needle = normaliseName(value);

  const normalised = rows.filter((row) => normaliseName(row.name) === needle);
  if (normalised.length === 1) return { row: normalised[0], exact: true };

  /*
   * A near match has to be a whole-word PREFIX, not any substring.
   * "Ordgeo LLC" against "Ordgeo" is a company that gained a suffix;
   * "Gel Cement" against "Cement" is a different material, and a plain
   * contains test accepted it - which is how gel cement would have been
   * imported as ordinary cement.
   */
  const isPrefixAtWordBoundary = (longer: string, shorter: string) =>
    longer.startsWith(shorter) &&
    (longer.length === shorter.length || longer[shorter.length] === " ");

  const near = rows.filter((row) => {
    const name = normaliseName(row.name);

    return (
      isPrefixAtWordBoundary(needle, name) ||
      isPrefixAtWordBoundary(name, needle)
    );
  });

  // One candidate is a rename; several is a guess, which is worse than
  // telling the user we could not tell.
  if (near.length === 1) return { row: near[0], exact: false };

  return { row: null, exact: false };
}

/**
 * The name behind a resolved id.
 *
 * A few General Info columns store the product name rather than its
 * id, because that is what the sheet's own dropdowns write. Resolving
 * to an id and then back to a name keeps the matching and the
 * correction list working while storing what the app expects.
 */
export function nameOf(
  rows: readonly NamedRow[],
  id: string | undefined,
): string | undefined {
  if (!id) return undefined;

  return rows.find((row) => row.id === id)?.name;
}

export function toKeyValue(
  rows: readonly { id: string; name: string }[],
): KeyValuePair[] {
  return rows as KeyValuePair[];
}
