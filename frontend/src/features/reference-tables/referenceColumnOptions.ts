// src/utils/referenceColumnOptions.ts
//
// Which fixed values a reference column offers, and how to show a
// value that is not among them.
//
// `ReferenceColumn.options` comes from the backend, where a table has
// a CHECK constraint. Where the backend sends none but the values are
// known to be fixed anyway, LOCAL_OPTIONS fills the gap from here.
//
// Kept free of imports so it can be unit tested directly.

/**
 * Options the backend does not send yet, by "<table key>.<column>".
 *
 * TEMPORARY. Each entry here is a value list that belongs in
 * ReferenceTableRegistry beside the CHECK-constrained ones, and
 * should be deleted from this file as soon as the backend sends it -
 * `optionsFor` already prefers the backend's list, so removing an
 * entry after the registry ships it changes nothing.
 *
 * employees.Position is here because General Info reads it: it splits
 * the employee list into hydrogeologists and supervisors by matching
 * `position.toLowerCase()` against exactly these two words. A typo
 * typed into that box - "Hydro geologist", a trailing space - does
 * not fail anywhere. It silently empties a dropdown on a sheet two
 * pages away, which is a miserable thing to track down.
 */
export const LOCAL_OPTIONS: Record<string, string[]> = {
  "employees.Position": ["Hydrogeologist", "Supervisor"],
};

/** Marks a stored value that is not one of the offered ones. */
export const UNLISTED_SUFFIX = " (not a listed value)";

/**
 * The fixed values a column offers, or null where it is free text.
 *
 * The backend's own list always wins. LOCAL_OPTIONS is the fallback,
 * so a registry that later gains a CHECK for the same column takes
 * over silently and the entry here becomes dead weight.
 */
export function optionsFor(
  tableKey: string,
  column: { name: string; options?: string[] | null },
): string[] | null {
  if (column.options && column.options.length > 0) return column.options;

  return LOCAL_OPTIONS[`${tableKey}.${column.name}`] ?? null;
}

export type ValueOption = {
  value: string;
  label: string;
  /** Set when the value is stored on the row but not offered. */
  isUnlisted?: boolean;
};

/**
 * The options to render, with the row's own value guaranteed present.
 *
 * Without this a stored value outside the list leaves the <select>
 * matching no option, so the browser shows the blank one - and the
 * next save of any other column on that row writes the blank back,
 * clearing a value nobody touched. That is a real hazard here: the
 * Position list is being narrowed to two words without anybody
 * knowing what the existing rows hold.
 *
 * Matching is exact, because a <select> matches its value exactly. A
 * row holding "supervisor" against an offered "Supervisor" is
 * therefore shown as unlisted rather than quietly treated as the
 * same - which is worth seeing, since General Info's own matching is
 * case-insensitive and would treat them alike.
 */
export function optionsWithCurrent(
  options: readonly string[],
  currentValue: string | number | null | undefined,
): ValueOption[] {
  const listed: ValueOption[] = options.map((option) => ({
    value: option,
    label: option,
  }));

  if (currentValue === null || currentValue === undefined) return listed;

  const current = String(currentValue);

  // "" is the blank option, which the caller renders itself.
  if (current === "") return listed;

  if (options.includes(current)) return listed;

  return [
    { value: current, label: `${current}${UNLISTED_SUFFIX}`, isUnlisted: true },
    ...listed,
  ];
}

/* ------------------------------------------------------------------ */
/* Columns that hold more than one value                               */
/* ------------------------------------------------------------------ */

/**
 * Columns where several of the options may be chosen at once, stored
 * comma-separated in the single text column.
 *
 * employees.Position is one because a person can be both the
 * hydrogeologist and the supervisor on a project. The column is
 * Text(100), so "Hydrogeologist, Supervisor" fits with no schema
 * change; a proper join table would be better and is the backend's to
 * build when it gets there.
 *
 * Keyed the same way as LOCAL_OPTIONS, and just as temporary.
 */
export const MULTI_VALUE_COLUMNS = new Set<string>(["employees.Position"]);

export function isMultiValueColumn(
  tableKey: string,
  column: { name: string },
): boolean {
  return MULTI_VALUE_COLUMNS.has(`${tableKey}.${column.name}`);
}

/** What separates the values in the stored string. */
const SEPARATOR = ", ";

/**
 * The values held in a multi-value cell.
 *
 * Tolerant of how the string was written, because much of it was
 * typed by hand before the column became a list: any spacing around
 * the commas, and a trailing comma, all read the same. Empty entries
 * are dropped rather than becoming a blank role.
 */
export function parseMultiValue(
  stored: string | number | null | undefined,
): string[] {
  if (stored === null || stored === undefined) return [];

  return String(stored)
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "");
}

/**
 * How a set of chosen values is stored.
 *
 * Null rather than "" when nothing is chosen, so an employee with no
 * role recorded is distinguishable from one whose roles were cleared,
 * and so the column matches every other empty field in the database.
 * Duplicates are collapsed; order is the caller's.
 */
export function formatMultiValue(values: readonly string[]): string | null {
  const unique = [...new Set(values.map((value) => value.trim()))].filter(
    (value) => value !== "",
  );

  return unique.length === 0 ? null : unique.join(SEPARATOR);
}

/**
 * Whether a multi-value cell holds `wanted`.
 *
 * Case-insensitive, matching how General Info has always compared a
 * position: the database holds display casing ("Hydrogeologist") and
 * the comparison is written in lower case.
 *
 * This is what lets one employee appear in both the hydrogeologist
 * and the supervisor dropdown. The old comparison was equality
 * against the whole cell, so "Hydrogeologist, Supervisor" matched
 * neither and the person vanished from both lists.
 */
export function containsValue(
  stored: string | number | null | undefined,
  wanted: string,
): boolean {
  const target = wanted.trim().toLowerCase();

  return parseMultiValue(stored).some(
    (value) => value.toLowerCase() === target,
  );
}

/* ------------------------------------------------------------------ */
/* Columns that store a code but should show a name                    */
/* ------------------------------------------------------------------ */

export type CodedOption = {
  /** What is stored in the column. */
  value: number;
  /** What the person picking it reads. */
  label: string;
};

/**
 * Enum-backed integer columns, by "<table key>.<column>".
 *
 * These are NOT reference tables and must never become ones. The
 * values are members of C# enums - CasingCaseType and CasingCategory
 * - and the code switches on them directly: casingEquipment.ts maps
 * CaseType to the shape each joint is drawn as, and the masterfile
 * importer finds screen, casing and bottom-cap equipment by Category.
 *
 * A row added to some new lookup table would therefore mean nothing
 * to either. It would resolve to "unknown", draw as plain pipe, and
 * drop out of the length totals - silently. The enum is the source of
 * truth, and extending it is a code change in both the backend and
 * casingEquipment.ts, not an edit somebody makes on a screen.
 *
 * Kept here so the column can at least be picked from rather than
 * typed: it was a free integer box, where 99 saved happily and the
 * equipment then vanished from the diagram.
 *
 * The numbers must match Helper/Enums.cs exactly.
 */
export const LOCAL_CODED_OPTIONS: Record<string, CodedOption[]> = {
  "casing-equipment.CaseType": [
    { value: 0, label: "None" },
    { value: 1, label: "UpperCasing" },
    { value: 2, label: "Crossover" },
    { value: 3, label: "LowerCasing" },
    { value: 4, label: "Centraliser" },
    { value: 5, label: "Screen" },
    { value: 6, label: "BottomCap" },
    { value: 7, label: "HeadCap" },
  ],

  "casing-equipment.Category": [
    { value: 0, label: "None" },
    { value: 1, label: "Casing" },
    { value: 2, label: "Screen" },
    { value: 3, label: "Centraliser" },
    { value: 4, label: "Crossover" },
    { value: 5, label: "BottomCap" },
    { value: 6, label: "HeadCap" },
  ],
};

/** The coded choices for a column, or null where it is a plain field. */
export function codedOptionsFor(
  tableKey: string,
  column: { name: string },
): CodedOption[] | null {
  return LOCAL_CODED_OPTIONS[`${tableKey}.${column.name}`] ?? null;
}

/**
 * The coded choices to render, with the row's own value guaranteed
 * present.
 *
 * Same reasoning as optionsWithCurrent: a stored code outside the
 * list would match no option, the browser would show the blank one,
 * and the next save of any other column would write that blank back.
 * Here it would also be the only visible sign that a row holds a code
 * the enum does not define.
 */
export function codedOptionsWithCurrent(
  options: readonly CodedOption[],
  currentValue: string | number | null | undefined,
): CodedOption[] {
  if (currentValue === null || currentValue === undefined || currentValue === "") {
    return [...options];
  }

  const current = Number(currentValue);

  if (!Number.isFinite(current)) return [...options];

  if (options.some((option) => option.value === current)) return [...options];

  return [
    { value: current, label: `${current}${UNLISTED_SUFFIX}` },
    ...options,
  ];
}

/**
 * Turns one value of a multi-value cell on or off.
 *
 * Written as a whole-cell operation rather than "add" and "remove" so
 * the caller never has to read the cell, decide, and write it back -
 * two checkboxes ticked quickly would otherwise race and one of them
 * would be lost.
 *
 * Order is the order of `offered`, with anything stored but not
 * offered kept in front of it. Without a fixed order the roles would
 * shuffle in the cell as they were ticked, and a cell that rewrites
 * itself on every click looks broken.
 */
export function toggleMultiValue(
  stored: string | number | null | undefined,
  value: string,
  checked: boolean,
  offered: readonly string[] = [],
): string | null {
  const current = new Set(parseMultiValue(stored));

  if (checked) current.add(value.trim());
  else current.delete(value.trim());

  /*
   * Unlisted values first, then the offered ones in their own order.
   * A role somebody recorded before the list existed - "Driller" -
   * must survive ticking an unrelated box.
   */
  const unlisted = [...current].filter((item) => !offered.includes(item));
  const listed = offered.filter((item) => current.has(item));

  return formatMultiValue([...unlisted, ...listed]);
}

/**
 * The choices to render for a MULTI-value cell.
 *
 * Separate from optionsWithCurrent, which compares the whole stored
 * string against the list. That is right for a single-value column
 * and wrong here: a cell holding "Hydrogeologist, Supervisor" is two
 * values, and testing the pair as one string finds it in no list and
 * offers the pair itself as a third choice.
 *
 * Each stored value is therefore checked on its own, and only those
 * genuinely outside the list are added - so a role recorded before
 * the list existed keeps a box of its own, and an ordinary
 * combination of offered roles adds nothing.
 */
export function multiOptionsWithCurrent(
  options: readonly string[],
  stored: string | number | null | undefined,
): ValueOption[] {
  const listed: ValueOption[] = options.map((option) => ({
    value: option,
    label: option,
  }));

  const unlisted = parseMultiValue(stored).filter(
    (value) => !options.includes(value),
  );

  // De-duplicated: the same stray value twice in one cell is one box.
  const seen = new Set<string>();

  const extra: ValueOption[] = [];

  for (const value of unlisted) {
    if (seen.has(value)) continue;
    seen.add(value);

    extra.push({
      value,
      label: `${value}${UNLISTED_SUFFIX}`,
      isUnlisted: true,
    });
  }

  return [...extra, ...listed];
}
