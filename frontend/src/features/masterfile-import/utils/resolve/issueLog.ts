// The issue list a resolution pass builds up as it goes.

import { matchByName } from "./matching.ts";
import type { ImportIssue, ImportOverrides, NamedRow } from "./types.ts";

/** Collects issues while resolving, so one pass reports everything. */
export class IssueLog {
  readonly issues: ImportIssue[] = [];

  private readonly seen = new Set<string>();

  private readonly overrides: ImportOverrides;

  constructor(overrides: ImportOverrides = {}) {
    this.overrides = overrides;
  }

  add(issue: ImportIssue) {
    this.issues.push(issue);
  }

  /**
   * Resolves one name to an id, recording what happened.
   *
   * A miss is a warning, a near match a note, and a value the user has
   * picked themselves is reported too - so the review always shows the
   * whole set of decisions rather than hiding the ones already dealt
   * with and leaving the list looking shorter than the work done.
   *
   * The same key may be looked up more than once (a phase used in
   * several log rows); only the first records an issue, and the rest
   * reuse the answer.
   */
  lookup<T extends NamedRow>(
    rows: readonly T[],
    value: string | null | undefined,
    { sheet, field, key }: { sheet: string; field: string; key: string },
  ): string | undefined {
    if (!value) return undefined;

    const override = this.overrides[key];

    const report = (issue: ImportIssue) => {
      if (this.seen.has(key)) return;

      this.seen.add(key);
      this.add(issue);
    };

    if (override !== undefined) {
      const chosen = rows.find((row) => row.id === override);

      report({
        key,
        severity: "note",
        sheet,
        field,
        value,
        options: rows.map((row) => ({ id: row.id, name: row.name })),
        resolvedId: chosen?.id,
        corrected: true,
        message: chosen
          ? `"${value}" set to "${chosen.name}".`
          : `"${value}" left empty on purpose.`,
      });

      // An override of "" is the user saying to leave it empty.
      return chosen?.id;
    }

    const { row, exact } = matchByName(rows, value);

    if (!row) {
      report({
        key,
        severity: "warning",
        sheet,
        field,
        value,
        options: rows.map((row) => ({ id: row.id, name: row.name })),
        message: `"${value}" is not in the reference tables. Pick the right one, or leave it empty.`,
      });

      return undefined;
    }

    if (!exact) {
      report({
        key,
        severity: "note",
        sheet,
        field,
        value,
        options: rows.map((row) => ({ id: row.id, name: row.name })),
        resolvedId: row.id,
        message: `Matched "${value}" to "${row.name}". Check this is right.`,
      });
    }

    return row.id;
  }
}
