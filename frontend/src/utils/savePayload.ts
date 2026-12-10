// src/utils/savePayload.ts
//
// Blank values on their way to the API.
//
// Every dropdown in the app renders its placeholder as
// `<option value="">`, so choosing "Select subcontractor" stores "" in
// the field rather than clearing it. SQL Server treats "" as a value,
// not as the absence of one, so a foreign key pointed at "" is
// rejected:
//
//   The MERGE statement conflicted with the FOREIGN KEY constraint
//   "FK_HG_GeneralInfo_SubContractor".
//
// The counterpart mistake is nulling too much. The fields that
// identify a record are non-nullable strings on the API models
// (`public string Id { get; set; }`), so sending null for one of them
// fails model binding with a 400 before the handler is reached — and
// `id` is blank on a first save, which is exactly when that bites.
//
// Hence two categories, not one: optional fields where blank means
// null, and identity fields where blank is legitimate.

/** Fields that must keep an empty string rather than become null. */
export const DEFAULT_IDENTITY_FIELDS = [
  "id",
  "projectId",
  "drillHoleId",
  "holeId",
] as const;

/**
 * Returns a copy of `payload` with blank optional values set to null.
 *
 * Preserved deliberately:
 *   - `0`, because a depth of 0 m is the ground surface, not a blank;
 *   - `false`, because an unticked checkbox is an answer;
 *   - identity fields, for the reason above.
 *
 * Nulled:
 *   - empty and whitespace-only strings;
 *   - NaN and Infinity, which a cleared number box can leave behind
 *     and which serialise to null in JSON anyway.
 */
export function withBlanksAsNull<T extends object>(
  payload: T,
  identityFields: readonly string[] = DEFAULT_IDENTITY_FIELDS,
): T {
  const identity = new Set(identityFields);
  const cleaned: Record<string, unknown> = { ...(payload as object) } as Record<
    string,
    unknown
  >;

  for (const [field, value] of Object.entries(cleaned)) {
    if (identity.has(field)) continue;

    if (typeof value === "string" && value.trim() === "") {
      cleaned[field] = null;
      continue;
    }

    if (typeof value === "number" && !Number.isFinite(value)) {
      cleaned[field] = null;
    }
  }

  return cleaned as unknown as T;
}

/**
 * The same treatment for a list of child rows — filling materials,
 * lithology layers, tubing intervals — each of which carries its own
 * id that must survive.
 */
export function withBlanksAsNullInList<T extends object>(
  rows: readonly T[],
  identityFields: readonly string[] = DEFAULT_IDENTITY_FIELDS,
): T[] {
  return rows.map((row) => withBlanksAsNull(row, identityFields));
}
