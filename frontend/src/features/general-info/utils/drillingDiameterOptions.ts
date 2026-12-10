// src/utils/drillingDiameterOptions.ts
//
// Which bit and reaming sizes each dropdown on General Info offers.
//
// HG_DrillingDiameter carries a Usage column - "drilling", "reaming"
// or "both" - and nothing read it. Both dropdowns were built from
// HG_REF_Diameter's `drilling` rows instead, so they showed the same
// four sizes: the reaming sizes were unreachable, and 4 3/4, which is
// a bit size only, was offered as something to ream with.
//
// HG_DrillingDiameter is also the table HG_GeneralInfo.DiameterId and
// ReamingDiameterId actually point at, which is the stronger reason
// to read it here.
//
// Kept free of imports so it can be unit tested directly.

export type DrillingDiameterRow = {
  id: string;
  diameter: string;
  diameterMm?: number | string | null;
  litresPerMetre?: number | string | null;
  usage?: string | null;
};

/** The shape the General Info cards already consume. */
export type DiameterOption = {
  id: string;
  label: string;
  value: string;
  unit: string;
  type: string;
};

export type DiameterUsage = "drilling" | "reaming";

/**
 * Whether a row belongs in the drilling or the reaming dropdown.
 *
 * "both" belongs in either. A row with no usage recorded is treated
 * as "both" rather than dropped: an unlabelled size is more likely to
 * be an old row than a mistake, and hiding it would quietly shorten a
 * list somebody relies on.
 */
export function usageAllows(
  usage: string | null | undefined,
  wanted: DiameterUsage,
): boolean {
  const value = (usage ?? "").trim().toLowerCase();

  if (value === "") return true;
  if (value === "both") return true;

  return value === wanted;
}

/**
 * The options for one dropdown.
 *
 * `value` carries the size in MILLIMETRES, with `unit` set to match,
 * rather than the imperial label. The label "8 1/2" is for reading;
 * the report mappers put `value` through Number(), and "8 1/2" is
 * NaN. The millimetre figure is already on the row, so nothing has to
 * parse a fraction.
 *
 * A row with no millimetre figure keeps an empty value. It is still
 * offered - it is a real choice someone recorded - but it contributes
 * no diameter to any calculation, which is the honest outcome for a
 * row that has no size.
 */
export function drillingDiameterOptions(
  rows: readonly DrillingDiameterRow[],
  wanted: DiameterUsage,
): DiameterOption[] {
  return rows
    .filter((row) => usageAllows(row.usage, wanted))
    .map((row) => {
      const mm = Number(row.diameterMm);

      return {
        id: String(row.id),
        label: row.diameter,
        value: Number.isFinite(mm) && mm > 0 ? String(mm) : "",
        unit: "mm",
        type: wanted,
      };
    });
}
