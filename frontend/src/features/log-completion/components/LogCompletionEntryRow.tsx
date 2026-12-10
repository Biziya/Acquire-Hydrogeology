import { Fragment } from "react";

import {
  expectedWeightKg,
  formatDateTime,
  formatHours,
  formatNumber,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "../utils/completionCalculations";
import type { LogIssue } from "../utils/logCompletionValidation";
import type { DerivedLogCompletionEntry, LogCompletionEntry } from "../types";

import { formatBags } from "#shared/utils/format.ts";
import { NumericInput } from "#shared/form/NumericInput.tsx";
import { SearchableSelect } from "#shared/form/SearchableSelect.tsx";
import type { SearchableOption } from "#shared/form/SearchableSelect.tsx";
import type { CompletionPhase } from "#shared/types/common.types.ts";

function parseNumber(value: string): number | null {
  const trimmed = value.trim();

  if (trimmed === "") {
    return null;
  }

  const parsed = Number(trimmed);

  return Number.isFinite(parsed) ? parsed : null;
}

export type UpdateLogEntry = <K extends keyof LogCompletionEntry>(
  id: string,
  field: K,
  value: LogCompletionEntry[K],
) => void;

type LogCompletionEntryRowProps = {
  entry: DerivedLogCompletionEntry;
  index: number;
  entryCount: number;
  isReadOnly: boolean;
  phaseById: Map<string, CompletionPhase>;
  phaseOptions: SearchableOption[];
  issuesById: Map<string, LogIssue[]>;
  updateEntry: UpdateLogEntry;
  moveEntry: (id: string, direction: -1 | 1) => void;
  removeEntry: (id: string) => void;
};

/** One phase row of the completion log, with its validation messages beneath. */
export function LogCompletionEntryRow({
  entry,
  index,
  entryCount,
  isReadOnly,
  phaseById,
  phaseOptions,
  issuesById,
  updateEntry,
  moveEntry,
  removeEntry,
}: LogCompletionEntryRowProps) {
  const phase = entry.phaseId
    ? phaseById.get(entry.phaseId)
    : undefined;

  const suggestedWeight = expectedWeightKg(
    entry.bags,
    phase ?? null,
  );

  // Flag a hand-edited weight rather than overwriting it:
  // the sheet has rows that deliberately override the
  // multiplier, so this is information, not an error.
  const isWeightOverridden =
    suggestedWeight !== null &&
    entry.weightKg !== null &&
    Math.abs(suggestedWeight - entry.weightKg) > 0.001;

  const rowIssues =
    issuesById.get(entry.id) ?? [];

  const hasRowError = rowIssues.some(
    (issue) => issue.severity === "error",
  );

  return (
    <Fragment>
    <tr
      className={`border-b border-slate-100 ${
        hasRowError ? "bg-[var(--color-danger-soft)]" : ""
      }`}
    >
      <td className="py-1.5 pr-2">
        {isReadOnly ? (
          formatDateTime(entry.fromDateTime)
        ) : (
          <input
            type="datetime-local"
            aria-invalid={rowIssues.some(
              (issue) => issue.field === "fromDateTime",
            )}
            value={toDateTimeLocalValue(entry.fromDateTime)}
            onChange={(event) =>
              updateEntry(
                entry.id,
                "fromDateTime",
                fromDateTimeLocalValue(event.target.value),
              )
            }
            className="rounded border border-slate-300 px-2 py-1 text-xs"
          />
        )}
      </td>

      {/* Derived: the next row's start time. */}
      <td className="py-1.5 pr-2 text-slate-500">
        {formatDateTime(entry.toDateTime)}
      </td>

      <td className="py-1.5 pr-2 text-slate-500">
        {formatHours(entry.durationHours)}
      </td>

      <td className="py-1.5 pr-2">
        {isReadOnly ? (
          formatNumber(entry.depthBottom)
        ) : (
          <NumericInput
            min={0}
            value={entry.depthBottom ?? null}
            aria-label="Bottom depth"
            aria-invalid={rowIssues.some(
              (issue) => issue.field === "depthBottom",
            )}
            onChange={(next) =>
              updateEntry(entry.id, "depthBottom", next)
            }
            className="w-20 rounded border border-[var(--color-rule)] px-2 py-1 text-xs tabular"
          />
        )}
      </td>

      <td className="py-1.5 pr-2">
        {isReadOnly ? (
          formatNumber(entry.depthTop)
        ) : (
          <NumericInput
            min={0}
            value={entry.depthTop ?? null}
            aria-label="Top depth"
            aria-invalid={rowIssues.some(
              (issue) => issue.field === "depthTop",
            )}
            onChange={(next) =>
              updateEntry(entry.id, "depthTop", next)
            }
            className="w-20 rounded border border-[var(--color-rule)] px-2 py-1 text-xs tabular"
          />
        )}
      </td>

      <td className="py-1.5 pr-2">
        {isReadOnly ? (
          (phase?.name ?? "-")
        ) : (
          <SearchableSelect
            value={entry.phaseId ?? null}
            options={phaseOptions}
            placeholder="Select phase"
            emptyLabel="No phase"
            aria-label="Phase"
            aria-invalid={rowIssues.some(
              (issue) => issue.field === "phaseId",
            )}
            className="w-52"
            onChange={(nextPhaseId) => {
              updateEntry(entry.id, "phaseId", nextPhaseId);

              // Re-derive the weight from the new phase's
              // bag size, unless the user already typed
              // a weight of their own.
              const nextPhase = nextPhaseId
                ? phaseById.get(nextPhaseId)
                : undefined;

              if (!isWeightOverridden) {
                updateEntry(
                  entry.id,
                  "weightKg",
                  expectedWeightKg(
                    entry.bags,
                    nextPhase ?? null,
                  ),
                );
              }
            }}
          />
        )}
      </td>

      <td className="py-1.5 pr-2">
        {isReadOnly ? (
          /*
           * Part bags are real: 2.5 bags of gravel
           * is half a bag. Formatting to 0 decimals
           * showed it as "3", so the saved log and
           * the read-only view disagreed, and the
           * Completion Report inherited the same
           * error (TC-LOG-507, TC-CR-302).
           */
          formatBags(entry.bags)
        ) : (
          <NumericInput
            // Negative bags hit a CHECK constraint
            // on save (TC-LOG-508).
            min={0}
            value={entry.bags ?? null}
            aria-label="Bags"
            onChange={(nextBags) => {
              updateEntry(entry.id, "bags", nextBags);

              if (!isWeightOverridden) {
                updateEntry(
                  entry.id,
                  "weightKg",
                  expectedWeightKg(nextBags, phase ?? null),
                );
              }
            }}
            className="w-16 rounded border border-[var(--color-rule)] px-2 py-1 text-xs tabular"
          />
        )}
      </td>

      <td className="py-1.5 pr-2">
        {isReadOnly ? (
          formatNumber(entry.weightKg)
        ) : (
          <input
            type="number"
            step="0.1"
            inputMode="decimal"
            value={entry.weightKg ?? ""}
            onChange={(event) =>
              updateEntry(
                entry.id,
                "weightKg",
                parseNumber(event.target.value),
              )
            }
            title={
              phase?.kgPerBag
                ? `${phase.name}: ${phase.kgPerBag} kg per bag`
                : undefined
            }
            className={`w-24 rounded border px-2 py-1 text-xs ${
              isWeightOverridden
                ? "border-amber-400 bg-amber-50"
                : "border-slate-300"
            }`}
          />
        )}
      </td>

      <td className="py-1.5 pr-2">
        {isReadOnly ? (
          entry.comment || "-"
        ) : (
          <input
            type="text"
            /* The column holds 1000; over that the
               save failed with a truncation error
               (TC-LOG-410). */
            maxLength={1000}
            value={entry.comment}
            onChange={(event) =>
              updateEntry(
                entry.id,
                "comment",
                event.target.value,
              )
            }
            className="w-40 rounded border border-slate-300 px-2 py-1 text-xs"
          />
        )}
      </td>

      {!isReadOnly && (
        <td className="whitespace-nowrap py-1.5 text-right">
          <button
            onClick={() => moveEntry(entry.id, -1)}
            disabled={index === 0}
            className="px-1 text-xs text-slate-500 disabled:opacity-30"
            title="Move up"
          >
            ↑
          </button>

          <button
            onClick={() => moveEntry(entry.id, 1)}
            disabled={index === entryCount - 1}
            className="px-1 text-xs text-slate-500 disabled:opacity-30"
            title="Move down"
          >
            ↓
          </button>

          <button
            onClick={() => removeEntry(entry.id)}
            className="pl-2 text-xs text-red-600 hover:underline"
          >
            Remove
          </button>
        </td>
      )}
    </tr>

    {/* Messages sit under the row they belong to, so
        a blocked save points at the offending row. */}
    {!isReadOnly && rowIssues.length > 0 && (
      <tr>
        <td colSpan={12} className="pb-2">
          <ul className="space-y-0.5">
            {rowIssues.map((issue, issueIndex) => (
              <li
                key={issueIndex}
                className={`text-[11px] leading-snug ${
                  issue.severity === "error"
                    ? "text-[var(--color-danger)]"
                    : "text-[var(--color-amber)]"
                }`}
              >
                {issue.message}
              </li>
            ))}
          </ul>
        </td>
      </tr>
    )}
    </Fragment>
  );
}
