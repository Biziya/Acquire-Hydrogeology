// src/utils/logCompletionValidation.ts
//
// Rules for the timed phase log.
//
// The page had none. A row could start before the row above it, which
// makes the derived duration negative, and the filling column could be
// recorded as moving downwards, which is the opposite of what filling
// does. Both saved happily and then produced wrong totals on the
// Completion and Final reports, which are sums over this log.

import type { LogCompletionEntry } from "../types/logCompletion.types";

export type LogIssue = {
  id: string;
  field: "fromDateTime" | "depthBottom" | "depthTop" | "bags" | "phaseId";
  message: string;
  severity: "error" | "warning";
};

export type LogValidation = {
  issues: LogIssue[];
  issuesById: Map<string, LogIssue[]>;
  canSave: boolean;
};

type ValidateOptions = {
  /** The hole's final depth, when known. Nothing is enforced without it. */
  maxDepth?: number | null;
};

function parseTime(value: string | null | undefined): number | null {
  if (!value) return null;

  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function validateLogEntries(
  entries: readonly LogCompletionEntry[],
  { maxDepth = null }: ValidateOptions = {},
): LogValidation {
  const issues: LogIssue[] = [];

  const add = (
    id: string,
    field: LogIssue["field"],
    message: string,
    severity: LogIssue["severity"] = "error",
  ) => issues.push({ id, field, message, severity });

  let previousTime: number | null = null;
  let previousRowNumber = 0;

  entries.forEach((entry, index) => {
    const rowNumber = index + 1;
    const startedAt = parseTime(entry.fromDateTime);

    /*
     * A row ends when the next one begins, so the start times carry the
     * whole timeline. A row that starts before the row above it gives
     * that row a negative duration, and the hour totals on both reports
     * are sums of those durations.
     */
    if (startedAt !== null) {
      if (previousTime !== null && startedAt < previousTime) {
        add(
          entry.id,
          "fromDateTime",
          `Starts before row ${previousRowNumber}, which would give that row a negative duration.`,
        );
      } else if (
        previousTime !== null &&
        startedAt === previousTime &&
        index < entries.length - 1
      ) {
        /*
         * Not warned on the last row. A new row is created carrying the
         * previous row's start time, so that it can be adjusted rather
         * than typed from scratch - warning about it the moment it
         * appears would mean every added row arrived complaining.
         *
         * A duplicate in the middle of the log is still worth flagging:
         * there the row above really is recorded as lasting no time.
         */
        add(
          entry.id,
          "fromDateTime",
          `Starts at the same time as row ${previousRowNumber}, so that row lasts no time at all.`,
          "warning",
        );
      }

      previousTime = startedAt;
      previousRowNumber = rowNumber;
    } else if (index < entries.length - 1) {
      /*
       * The last row may legitimately have no start yet - the work has
       * not happened. An earlier row without one breaks the chain,
       * because the row above it has no end.
       */
      add(
        entry.id,
        "fromDateTime",
        "Enter a start time. The row above ends when this one begins.",
      );
    }

    const { depthBottom, depthTop } = entry;

    for (const [field, value] of [
      ["depthBottom", depthBottom],
      ["depthTop", depthTop],
    ] as const) {
      if (value !== null && value !== undefined && value < 0) {
        add(entry.id, field, "Depth cannot be negative.");
      }

      if (
        value !== null &&
        value !== undefined &&
        maxDepth !== null &&
        maxDepth > 0 &&
        value > maxDepth
      ) {
        add(
          entry.id,
          field,
          `Deeper than the hole's final depth of ${maxDepth} m.`,
          "warning",
        );
      }
    }

    /*
     * Both depths are measured down from ground, and filling raises the
     * column, so after a row the top of the fill is SHALLOWER than
     * before it: Top must be the smaller number. Recording the reverse
     * says the column went down, which filling cannot do.
     */
    if (
      depthBottom !== null &&
      depthBottom !== undefined &&
      depthTop !== null &&
      depthTop !== undefined &&
      depthTop > depthBottom
    ) {
      add(
        entry.id,
        "depthTop",
        "Top is deeper than Bottom. Filling raises the column, so Top should be the shallower depth.",
      );
    }

    // Bags belong to a filling phase, and a count is never negative.
    if (entry.bags !== null && entry.bags !== undefined && entry.bags < 0) {
      add(entry.id, "bags", "Bags cannot be negative.");
    }
  });

  const issuesById = new Map<string, LogIssue[]>();

  for (const issue of issues) {
    const existing = issuesById.get(issue.id);

    if (existing) {
      existing.push(issue);
    } else {
      issuesById.set(issue.id, [issue]);
    }
  }

  return {
    issues,
    issuesById,
    canSave: !issues.some((issue) => issue.severity === "error"),
  };
}
