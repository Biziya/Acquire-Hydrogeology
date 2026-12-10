// src/utils/phaseGrouping.ts
//
// Grouping the completion report's hour rows by what they share.
//
// The phase names in HG_CompletionPhase repeat their own category:
// "Logging Phase 1", "Logging Phase 2", "Logging Phase 3", and
// "Standby - Gravel curing", "Standby - Clay Plug curing", "Standby -
// Cement curing". Printed one per line, the report reads
//
//     Logging Phase 1 .... 4.0
//     Logging Phase 2 .... 2.5
//     Logging Phase 3 .... 1.0
//
// where what is wanted is the category once and the phases under it.
//
// The grouping is taken from the names themselves rather than from the
// Category column, because the category says "Geophysic" while the
// names say "Logging Phase" - printing the category would relabel
// rows that people recognise. Whatever the names share is what gets
// hoisted.
//
// Kept free of imports so it can be unit tested directly.

export type LabelledRow = { label: string; hours: number | null };

export type RowGroup = {
  /** Shared leading text, or null where the row stands alone. */
  prefix: string | null;
  /** The rows, with the shared text removed from their labels. */
  rows: LabelledRow[];
};

/** Splits a label into what it may share and what is its own. */
export function splitLabel(label: string): {
  prefix: string | null;
  rest: string;
} {
  const trimmed = label.trim();

  /*
   * An explicit separator first: "Standby - Gravel curing". Only the
   * FIRST one, so "Standby - Gel & Head Cement curing" keeps the rest
   * of its name intact.
   */
  const dash = trimmed.indexOf(" - ");

  if (dash > 0) {
    return {
      prefix: trimmed.slice(0, dash).trim(),
      rest: trimmed.slice(dash + 3).trim(),
    };
  }

  /*
   * Otherwise a trailing number: "Logging Phase 1". The number alone
   * is what distinguishes these, and it is what should be left on the
   * line.
   */
  const numbered = /^(.*?)\s+(\d+)$/.exec(trimmed);

  if (numbered && numbered[1].trim() !== "") {
    return { prefix: numbered[1].trim(), rest: numbered[2] };
  }

  return { prefix: null, rest: trimmed };
}

/**
 * Groups consecutive rows that share a prefix.
 *
 * Consecutive, not gathered from across the list: the rows are in the
 * order the work happens, and reordering them to collect a category
 * would break the sequence somebody reads down.
 *
 * A prefix shared by only ONE row is not hoisted - "Standby driller"
 * on its own reads better whole than as a heading with a blank line
 * under it.
 */
export function groupRowsByPrefix(
  rows: readonly LabelledRow[],
): RowGroup[] {
  const groups: RowGroup[] = [];

  for (const row of rows) {
    const { prefix, rest } = splitLabel(row.label);
    const last = groups[groups.length - 1];

    if (prefix !== null && last && last.prefix === prefix) {
      last.rows.push({ label: rest, hours: row.hours });
      continue;
    }

    groups.push({
      prefix,
      rows: [{ label: prefix === null ? row.label : rest, hours: row.hours }],
    });
  }

  /*
   * A group of one keeps its full label: hoisting a prefix above a
   * single row just splits one line into two.
   */
  return groups.map((group) =>
    group.prefix !== null && group.rows.length === 1
      ? {
          prefix: null,
          rows: [
            {
              label: `${group.prefix} ${group.rows[0].label}`.trim(),
              hours: group.rows[0].hours,
            },
          ],
        }
      : group,
  );
}
