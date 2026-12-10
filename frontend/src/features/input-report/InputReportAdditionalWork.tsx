import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";

import {
  formatHours,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "#features/log-completion/utils/completionCalculations.ts";

import { formatDateTime } from "#shared/utils/format.ts";

import type { InputReportAdditionalWork as AdditionalWork } from "./types";

type InputReportAdditionalWorkProps = {
  additionalWork: AdditionalWork[];
  isReadOnly: boolean;
  addAdditionalWork: () => void;
  updateAdditionalWork: <K extends keyof AdditionalWork>(
    id: string,
    field: K,
    value: AdditionalWork[K],
  ) => void;
  removeAdditionalWork: (id: string) => void;
};

/** Additional work requested by the customer, one timed task per row. */
export function InputReportAdditionalWork({
  additionalWork,
  isReadOnly,
  addAdditionalWork,
  updateAdditionalWork,
  removeAdditionalWork,
}: InputReportAdditionalWorkProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">
          <LocalizedText messageKey="ui.additionalWorkRequestedByTheCustomer" /></h2>

        {!isReadOnly && (
          <button
            onClick={addAdditionalWork}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <LocalizedText messageKey="ui.addTask" /></button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
              <th className="py-2 font-medium"><LocalizedText messageKey="ui.task" /></th>
              <th className="py-2 font-medium"><LocalizedText messageKey="sheet.start" /></th>
              <th className="py-2 font-medium"><LocalizedText messageKey="sheet.end" /></th>
              <th className="py-2 font-medium"><LocalizedText messageKey="sheet.durationHours" /></th>
              {!isReadOnly && <th className="py-2" />}
            </tr>
          </thead>

          <tbody>
            {additionalWork.length === 0 && (
              <tr>
                <td
                  colSpan={isReadOnly ? 4 : 5}
                  className="py-6 text-center text-xs text-slate-400"
                >
                  <LocalizedText messageKey="ui.noAdditionalWorkRecorded" /></td>
              </tr>
            )}

            {additionalWork.map((work) => {
              const durationHours =
                work.startDateTime && work.endDateTime
                  ? (new Date(work.endDateTime).getTime() -
                      new Date(work.startDateTime).getTime()) /
                    3600000
                  : null;

              return (
                <tr key={work.id} className="border-b border-slate-100">
                  <td className="py-1.5 pr-2">
                    {isReadOnly ? (
                      work.task || "-"
                    ) : (
                      <input
                        type="text"
                        /* The column holds 500 (TC-INP-506). */
                        maxLength={500}
                        value={work.task}
                        onChange={(event) =>
                          updateAdditionalWork(
                            work.id,
                            "task",
                            event.target.value,
                          )
                        }
                        className="w-64 rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                    )}
                  </td>

                  {(["startDateTime", "endDateTime"] as const).map(
                    (key) => (
                      <td key={key} className="py-1.5 pr-2">
                        {isReadOnly ? (
                          formatDateTime(work[key])
                        ) : (
                          <input
                            type="datetime-local"
                            value={toDateTimeLocalValue(work[key])}
                            onChange={(event) =>
                              updateAdditionalWork(
                                work.id,
                                key,
                                fromDateTimeLocalValue(
                                  event.target.value,
                                ),
                              )
                            }
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          />
                        )}
                      </td>
                    ),
                  )}

                  <td className="py-1.5 pr-2 text-slate-500">
                    {formatHours(durationHours)}
                  </td>

                  {!isReadOnly && (
                    <td className="py-1.5 text-right">
                      <button
                        onClick={() => removeAdditionalWork(work.id)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        <LocalizedText messageKey="ui.remove" /></button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
