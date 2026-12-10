// src/utils/casingLengthOptions.ts
//
// Which joint lengths a row may be given, from HG_REF_CasingLength.
//
// The lengths used to be three hardcoded arrays in common.types.ts.
// They mixed two suppliers: 5.73 is KNK's casing joint and 5.66 is
// Stuewa's screen, while Stuewa casing is 5.70 and was not offered at
// all. So a hole cased by Stuewa could only be built from KNK's
// lengths, and every joint was out by 3 cm - 60 cm over twenty of
// them, which is the kind of error that shows up as a string that
// will not reach the bottom.
//
// The supplier is free text on the length table and an id on the
// hole, so the two are matched by the supplier's NAME. That is
// fragile, and deliberately visible here rather than hidden: a name
// that does not match falls back to every length rather than to none,
// because an over-long list is recoverable and an empty one stops
// work.
//
// Kept free of imports so it can be unit tested directly.

export type CasingLengthRow = {
  id?: string | null;
  supplier?: string | null;
  lengthM?: number | string | null;
  kind?: string | null;
};

/** Which list a joint draws from. */
export type LengthKind = "casing" | "screen" | "cap" | "headCap" | "bottomCap";

function sameSupplier(
  rowSupplier: string | null | undefined,
  wanted: string | null | undefined,
): boolean {
  const a = (rowSupplier ?? "").trim().toLowerCase();
  const b = (wanted ?? "").trim().toLowerCase();

  return a !== "" && a === b;
}

/**
 * The lengths offered for one kind of joint and one supplier.
 *
 * `supplierName` is the name as HG_REF_Supplier spells it. When it is
 * absent, or matches no row, every length of that kind is offered -
 * see the note above on why that is the safer failure.
 *
 * Sorted ascending and de-duplicated: two suppliers both making a
 * 2.00 m joint is one choice to the person picking.
 */
export function casingLengthOptions(
  rows: readonly CasingLengthRow[],
  kind: LengthKind,
  supplierName?: string | null,
): number[] {
  const ofKind = rows.filter(
    (row) => (row.kind ?? "").trim().toLowerCase() === kind.toLowerCase(),
  );

  const forSupplier = ofKind.filter((row) =>
    sameSupplier(row.supplier, supplierName),
  );

  // An unmatched supplier gets the whole list, not an empty one.
  const chosen = forSupplier.length > 0 ? forSupplier : ofKind;

  const lengths = new Set<number>();

  for (const row of chosen) {
    const value = Number(row.lengthM);

    if (Number.isFinite(value) && value > 0) {
      lengths.add(Number(value.toFixed(2)));
    }
  }

  return [...lengths].sort((first, second) => first - second);
}

/** Prefer explicit cap kinds; legacy `cap` is a fallback only until that kind is configured. */
export function capLengthOptions(
  rows: readonly CasingLengthRow[],
  kind: "headCap" | "bottomCap",
  supplierName?: string | null,
): number[] {
  const specific = rows.filter((row) => (row.kind ?? "").trim().toLowerCase() === kind.toLowerCase());
  if (specific.length > 0) return casingLengthOptions(specific, kind, supplierName);
  return casingLengthOptions(rows, "cap", supplierName);
}

/**
 * The length a new joint of this kind should default to.
 *
 * The longest, because that is the one actually run down the hole;
 * the shorter ones exist to make up the remainder at the bottom.
 * Null when the table offers nothing, which the caller reads as
 * "leave the length alone" rather than substituting a number.
 */
export function defaultCasingLength(options: readonly number[]): number | null {
  return options.length === 0 ? null : options[options.length - 1];
}

/**
 * Every length of a kind, whoever makes it.
 *
 * For the list shown when a row's supplier is not yet known.
 */
export function allLengthsOfKind(
  rows: readonly CasingLengthRow[],
  kind: LengthKind,
): number[] {
  return casingLengthOptions(rows, kind, null);
}
