import {
  formatDateTime,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "../utils/completionCalculations";
import type { LogCompletionModel } from "../types";

type LogCompletionHeaderProps = {
  activeLog: LogCompletionModel;
  subcontractorName: string;
  hydrogeologistName: string;
  supervisorName: string;
  isReadOnly: boolean;
  updateStartDateTime: (value: string | null) => void;
};

/** Hole, subcontractor and staff from General Info, plus the log's start time. */
export function LogCompletionHeader({
  activeLog,
  subcontractorName,
  hydrogeologistName,
  supervisorName,
  isReadOnly,
  updateStartDateTime,
}: LogCompletionHeaderProps) {
  return (
    <section className="mb-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Цооногийн / Hole N°
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {activeLog.drillHoleId || "-"}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">
            Компани / Subcontractor
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {subcontractorName}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">
            Ахлагч / Hydrogeologist
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {hydrogeologistName}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">
            Ахлагч / Supervisor
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {supervisorName}
          </p>
        </div>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <label className="text-xs font-medium text-slate-500">
          Эхлэх огноо ба цаг / Start date and time
        </label>

        {isReadOnly ? (
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {formatDateTime(activeLog.startDateTime)}
          </p>
        ) : (
          <input
            type="datetime-local"
            value={toDateTimeLocalValue(activeLog.startDateTime)}
            onChange={(event) =>
              updateStartDateTime(
                fromDateTimeLocalValue(event.target.value),
              )
            }
            className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        )}
      </div>
    </section>
  );
}
