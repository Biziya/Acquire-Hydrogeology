// src/utils/casingDiameterOptions.ts
//
// The nominal sizes offered for a hole's upper and lower casing.
//
// These used to come from HG_REF_Diameter's `casing` rows, which held
// two sizes: DN 100 and DN 125. The tubing sheet meanwhile reads
// HG_REF_TubingSize, which holds five - DN 80, 100, 125, 150 and 175.
// Two tables for one thing, so three sizes a hole could actually be
// cased with could not be picked on General Info, and the two lists
// could drift further apart with every row anyone added.
//
// HG_REF_TubingSize wins because it is the one the Reference Tables
// page can edit, under "Tubing sizes". HG_REF_Diameter is not in the
// registry at all, so nobody could add a size to it without a SQL
// prompt.
//
// Kept free of imports so it can be unit tested directly.

export type CasingDiameterOption = {
  /** Identifies the choice; the tubing size row's own id. */
  id: string;
  /** What the person picking reads, e.g. "DN 100". */
  label: string;
  /** What is stored, as text: the nominal size in mm. */
  value: string;
};

/** Marks a size held on the hole that the size table does not list. */
export const UNLISTED_SIZE_SUFFIX = " (not in tubing sizes)";

/**
 * Formats a nominal size as it is stored and compared.
 *
 * The column is DECIMAL, so 100 arrives as 100.000. The hole stores a
 * number, and General Info compares the two as strings - so "100.000"
 * and "100" would never match and the dropdown would show nothing
 * selected on a hole that is perfectly well filled in.
 */
export function sizeValue(nominalDn: number | string): string {
  return String(Number(nominalDn));
}

/**
 * The choices for an upper or lower casing dropdown.
 *
 * `current` is the size already on the hole. It is always offered,
 * even where the table has no such row: a hole cased before the size
 * was added to the table must not have its value silently discarded
 * the moment somebody opens the dropdown.
 *
 * Sorted by size rather than by the table's SortOrder, because a
 * person picking a diameter scans for a number.
 */
export function casingDiameterOptions(
  tubingSizes: readonly { id?: string | null; nominalDn?: number | null }[],
  current?: number | string | null,
): CasingDiameterOption[] {
  const options: CasingDiameterOption[] = [];
  const seen = new Set<string>();

  for (const size of tubingSizes) {
    const dn = Number(size.nominalDn);

    if (!Number.isFinite(dn) || dn <= 0) continue;

    const value = sizeValue(dn);

    if (seen.has(value)) continue;
    seen.add(value);

    options.push({
      id: size.id ? String(size.id) : `dn-${value}`,
      label: `DN ${value}`,
      value,
    });
  }

  options.sort((first, second) => Number(first.value) - Number(second.value));

  const currentValue =
    current === null || current === undefined || current === ""
      ? null
      : sizeValue(current);

  if (currentValue !== null && !seen.has(currentValue)) {
    options.unshift({
      id: `dn-${currentValue}`,
      label: `DN ${currentValue}${UNLISTED_SIZE_SUFFIX}`,
      value: currentValue,
    });
  }

  return options;
}
