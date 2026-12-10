import type { Locale } from "#shared/i18n/locales.ts";

import type { AirliftReportSummary } from "../types";
import type { AIRLIFT_SESSION_TEXT } from "../utils/airliftSessionLabels";

type AirliftSessionBarProps = {
  labels: (typeof AIRLIFT_SESSION_TEXT)[Locale];
  sessions: AirliftReportSummary[];
  selectedReportId: string | null;
  runNumbers: Map<string, number>;
  sessionsLoading: boolean;
  sessionsError: string | null;
  deletingSession: boolean;
  isEditing: boolean;
  isSaving: boolean;
  isLoading: boolean;
  onNewReport: () => void;
  onSelectReport: (reportId: string) => void;
};

/** The list of a hole's Airlift sessions, with the "new session" action. */
export function AirliftSessionBar({
  labels,
  sessions,
  selectedReportId,
  runNumbers,
  sessionsLoading,
  sessionsError,
  deletingSession,
  isEditing,
  isSaving,
  isLoading,
  onNewReport,
  onSelectReport,
}: AirliftSessionBarProps) {
  return (
    <section className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900">
          {labels.heading}
        </h2>
        {!isEditing && (
          <button
            type="button"
            onClick={onNewReport}
            disabled={
              sessionsLoading || isLoading || isSaving || deletingSession
            }
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + {labels.newAirlift}
          </button>
        )}
      </div>
      {sessionsLoading && (
        <p className="mt-2 text-sm text-slate-500">{labels.loading}</p>
      )}
      {!sessionsLoading && sessions.length === 0 && !sessionsError && (
        <p className="mt-2 text-sm text-slate-500">{labels.noSessions}</p>
      )}
      {sessionsError && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {sessionsError}
        </p>
      )}
      {sessions.length > 0 && (
        <div
          className="mt-3 flex flex-wrap gap-2"
          role="group"
          aria-label={labels.heading}
        >
          {sessions.map((session) => (
            <button
              key={session.id}
              type="button"
              disabled={
                isEditing ||
                isSaving ||
                sessionsLoading ||
                isLoading ||
                deletingSession
              }
              onClick={() => onSelectReport(session.id)}
              aria-pressed={selectedReportId === session.id && !isEditing}
              className={`rounded-lg border px-3 py-2 text-left text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60 ${
                selectedReportId === session.id && !isEditing
                  ? "border-blue-500 bg-blue-50 text-blue-900"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
              }`}
            >
              <span className="block font-semibold">
                Run {runNumbers.get(session.id)} · {labels.sessionDate}:{" "}
                {session.headerDate || "—"}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
