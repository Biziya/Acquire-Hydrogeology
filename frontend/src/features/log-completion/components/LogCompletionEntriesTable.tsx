import { formatNumber } from "../utils/completionCalculations";
import type { LogIssue } from "../utils/logCompletionValidation";
import type { DerivedLogCompletionEntry } from "../types";
import { LogCompletionEntryRow } from "./LogCompletionEntryRow";
import type { UpdateLogEntry } from "./LogCompletionEntryRow";

import type { SearchableOption } from "#shared/form/SearchableSelect.tsx";
import type { CompletionPhase } from "#shared/types/common.types.ts";

type LogCompletionEntriesTableProps = {
  derivedEntries: DerivedLogCompletionEntry[];
  isReadOnly: boolean;
  phaseById: Map<string, CompletionPhase>;
  phaseOptions: SearchableOption[];
  issuesById: Map<string, LogIssue[]>;
  totalWeightKg: number;
  addEntry: () => void;
  updateEntry: UpdateLogEntry;
  moveEntry: (id: string, direction: -1 | 1) => void;
  removeEntry: (id: string) => void;
};

/** The phase log: one row per phase, each ending where the next begins. */
export function LogCompletionEntriesTable({
  derivedEntries,
  isReadOnly,
  phaseById,
  phaseOptions,
  issuesById,
  totalWeightKg,
  addEntry,
  updateEntry,
  moveEntry,
  removeEntry,
}: LogCompletionEntriesTableProps) {
  return (
    <div className="min-w-0">
      {/* Phase log ------------------------------------------------ */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Log
            </h2>
            <p className="text-xs text-slate-500">
              Each row ends when the next begins, so the order matters.
            </p>
          </div>

          {!isReadOnly && (
            <button
              onClick={addEntry}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Add row
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                <th className="py-2 font-medium">From</th>
                <th className="py-2 font-medium">To</th>
                <th className="py-2 font-medium">Hours</th>
                <th className="py-2 font-medium">Bottom</th>
                <th className="py-2 font-medium">Top</th>
                <th className="py-2 font-medium">Phase</th>
                <th className="py-2 font-medium">Bags</th>
                <th className="py-2 font-medium">Weight (kg)</th>
                <th className="py-2 font-medium">Comment</th>
                {!isReadOnly && <th className="py-2" />}
              </tr>
            </thead>

            <tbody>
              {derivedEntries.length === 0 && (
                <tr>
                  <td
                    colSpan={isReadOnly ? 9 : 10}
                    className="py-6 text-center text-xs text-slate-400"
                  >
                    No log rows yet.
                  </td>
                </tr>
              )}

              {derivedEntries.map((entry, index) => (
                <LogCompletionEntryRow
                  key={entry.id}
                  entry={entry}
                  index={index}
                  entryCount={derivedEntries.length}
                  isReadOnly={isReadOnly}
                  phaseById={phaseById}
                  phaseOptions={phaseOptions}
                  issuesById={issuesById}
                  updateEntry={updateEntry}
                  moveEntry={moveEntry}
                  removeEntry={removeEntry}
                />
              ))}
            </tbody>

            <tfoot>
              <tr>
                <td colSpan={7} className="pt-3 text-xs text-slate-500">
                  Total weight
                </td>
                <td className="pt-3 font-semibold text-slate-900">
                  {formatNumber(totalWeightKg)} kg
                </td>
                <td />
                {!isReadOnly && <td />}
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
