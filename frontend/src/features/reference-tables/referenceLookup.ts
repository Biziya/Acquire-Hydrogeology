// src/utils/referenceLookup.ts
//
// Turning another reference table's rows into the options of a
// dropdown.
//
// `ReferenceColumn.options` already drives a <select>, but it is a
// flat list of strings from a CHECK constraint, where the value and
// the label are the same word. A foreign key is not that: the value
// stored on the row is DepartmentId, and the thing a person needs to
// read is the department's name. Hence a second, separate descriptor.
//
// Kept free of imports so it can be unit tested directly.

import type {
  ReferenceColumnKind,
  ReferenceLookup,
  ReferenceRow,
  ReferenceTableDefinition,
} from "./types.ts";

export type { ReferenceLookup };

export type LookupOption = {
  value: string;
  label: string;
  /** Set when the row this value points at no longer exists. */
  isOrphan?: boolean;
};

/** How a value read back out of a <select> should be stored. */
export function coerceLookupValue(
  raw: string,
  kind: ReferenceColumnKind,
): string | number | null {
  // The empty option means "no department", which is null, not 0.
  if (raw === "") return null;

  if (kind === "Number" || kind === "Integer") {
    const parsed = Number(raw);

    /*
     * A non-numeric value on a numeric column should not become NaN -
     * that serialises to null in JSON and would silently clear the
     * field. Keeping the raw string lets the backend reject it.
     */
    return Number.isFinite(parsed) ? parsed : raw;
  }

  return raw;
}

/**
 * The options for one lookup dropdown.
 *
 * Sorted by label so a long department list is scannable, and
 * de-duplicated on the value because a reference table with a
 * repeated key would otherwise give React two options with the same
 * key.
 *
 * `currentValue` matters: an employee may carry a DepartmentId whose
 * department has since been deleted or renamed out from under it. If
 * that value were simply absent from the list the <select> would fall
 * back to showing the blank option, and the first save of an
 * unrelated column on that row would quietly clear the department.
 * So an unmatched current value is kept, marked, and labelled with
 * the raw id so somebody can see what happened.
 */
export function buildLookupOptions(
  rows: readonly ReferenceRow[] | null | undefined,
  lookup: ReferenceLookup,
  currentValue?: string | number | null,
): LookupOption[] {
  const { options: sorted, seen } = sortedLookupOptions(rows ?? [], lookup);
  const options = [...sorted];

  if (
    currentValue !== null &&
    currentValue !== undefined &&
    currentValue !== ""
  ) {
    const current = String(currentValue);

    if (!seen.has(current)) {
      options.unshift({
        value: current,
        label: `${current} (not in ${lookup.table})`,
        isOrphan: true,
      });
    }
  }

  return options;
}

type SortedLookup = { options: readonly LookupOption[]; seen: ReadonlySet<string> };

/*
 * Every cell of a lookup column asks for the same list, and building it
 * sorts the whole lookup table. It only depends on the rows array (a new
 * one arrives whenever the lookup is reloaded) and the two columns, so it
 * is built once per pair; the WeakMap lets old row arrays go.
 */
const sortedLookupCache = new WeakMap<readonly ReferenceRow[], Map<string, SortedLookup>>();

function sortedLookupOptions(
  rows: readonly ReferenceRow[],
  lookup: ReferenceLookup,
): SortedLookup {
  const cacheKey = `${lookup.valueColumn}\u0000${lookup.labelColumn}`;
  let byColumns = sortedLookupCache.get(rows);

  if (!byColumns) {
    byColumns = new Map();
    sortedLookupCache.set(rows, byColumns);
  }

  const cached = byColumns.get(cacheKey);

  if (cached) return cached;

  const seen = new Set<string>();
  const options: LookupOption[] = [];

  for (const row of rows) {
    const rawValue = row[lookup.valueColumn];

    // A row with no key cannot be referenced, so it is not an option.
    if (rawValue === null || rawValue === undefined || rawValue === "") {
      continue;
    }

    const value = String(rawValue);

    if (seen.has(value)) continue;
    seen.add(value);

    const rawLabel = row[lookup.labelColumn];

    /*
     * Fall back to the id when the name is blank rather than showing
     * an empty line: an unnamed department is still selectable, and a
     * list with a gap in it looks like a rendering fault.
     */
    const label =
      rawLabel === null || rawLabel === undefined || String(rawLabel) === ""
        ? value
        : String(rawLabel);

    options.push({ value, label });
  }

  options.sort((a, b) => a.label.localeCompare(b.label));

  const built = { options, seen };
  byColumns.set(cacheKey, built);

  return built;
}

/**
 * Strips the schema's prefixes from a SQL table name.
 *
 * Every reference table is HG_REF_Something, with a few older ones at
 * HG_Something. What is left is the entity: HG_REF_Department becomes
 * "department".
 */
function entityName(table: string): string {
  return table.toLowerCase().replace(/^(hg_)?(ref_)?/, "");
}

/**
 * Works out which table a foreign-key column points at, from the
 * registry alone.
 *
 * The explicit `lookup` on a column is better and wins where the
 * backend sends one. This is the fallback for where it does not.
 *
 * Note what the registry actually looks like: EVERY table's key
 * column is plainly "Id", so a column called DepartmentId can never
 * be matched against another table's key column by name - there is no
 * table whose key is called DepartmentId. The entity name is the only
 * thing that carries the link, and it is in the SQL table name:
 * HG_REF_Department. So the rule is to strip the "Id" suffix off the
 * column and match the remainder against that.
 *
 * Deliberately narrow, because a wrong guess here puts the wrong
 * names in front of somebody choosing a department:
 *
 *   - the column must end in "Id" and have something before it.
 *   - what is before it must equal the target's entity name exactly,
 *     ignoring case and the schema prefix. No plural handling, no
 *     partial or prefix matching.
 *   - a table never points at itself.
 *   - exactly one table must match; two is ambiguous and picking
 *     either is a coin toss.
 *
 * Across the real registry this resolves exactly one column,
 * employees.DepartmentId, to the departments table, and nothing else.
 *
 * The value is the target's own key column, and the label is its
 * first text column that is not the key - the convention every one of
 * these tables follows. Where there is no such column the key is
 * used, which still gives a dropdown of valid ids and so still
 * prevents a foreign key that does not exist.
 */
export function inferLookup(
  column: { name: string },
  ownTableKey: string,
  definitions: readonly ReferenceTableDefinition[],
): ReferenceLookup | null {
  const name = column.name;

  if (name.length <= 2 || !name.toLowerCase().endsWith("id")) return null;

  const stem = name.slice(0, -2).toLowerCase();

  const candidates = definitions.filter(
    (definition) =>
      definition.key !== ownTableKey &&
      (entityName(definition.table) === stem ||
        // A registry that does name its keys DepartmentId still works.
        definition.keyColumn.toLowerCase() === name.toLowerCase()),
  );

  if (candidates.length !== 1) return null;

  const target = candidates[0];

  const labelColumn =
    target.columns.find(
      (candidate) =>
        candidate.kind === "Text" &&
        candidate.name.toLowerCase() !== target.keyColumn.toLowerCase(),
    )?.name ?? target.keyColumn;

  return {
    table: target.key,
    valueColumn: target.keyColumn,
    labelColumn,
  };
}

/**
 * The lookup to use for a column, explicit metadata first.
 */
export function lookupFor(
  column: { name: string; lookup?: ReferenceLookup | null },
  ownTableKey: string,
  definitions: readonly ReferenceTableDefinition[],
): ReferenceLookup | null {
  return column.lookup ?? inferLookup(column, ownTableKey, definitions);
}
