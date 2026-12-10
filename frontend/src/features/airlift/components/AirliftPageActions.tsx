import type { MouseEventHandler } from "react";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import type { Locale } from "#shared/i18n/locales.ts";

import type { AIRLIFT_SESSION_TEXT } from "../utils/airliftSessionLabels";

type AirliftPageActionsProps = {
  locale: Locale;
  labels: (typeof AIRLIFT_SESSION_TEXT)[Locale];
  hasActiveReport: boolean;
  isEditing: boolean;
  isSaving: boolean;
  isLoading: boolean;
  sessionsLoading: boolean;
  deletingSession: boolean;
  selectedReportId: string | null;
  sourcesReady: boolean;
  onEdit: MouseEventHandler<HTMLButtonElement>;
  onDeleteSession: () => Promise<void>;
  onPrint: MouseEventHandler<HTMLButtonElement>;
  onCancel: MouseEventHandler<HTMLButtonElement>;
  onSave: () => Promise<void>;
};

/** Edit / delete / print, or cancel / save while editing, for the active Run. */
export function AirliftPageActions({
  locale,
  labels,
  hasActiveReport,
  isEditing,
  isSaving,
  isLoading,
  sessionsLoading,
  deletingSession,
  selectedReportId,
  sourcesReady,
  onEdit,
  onDeleteSession,
  onPrint,
  onCancel,
  onSave,
}: AirliftPageActionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {hasActiveReport && !isEditing && (
        <>
          <button
            onClick={onEdit}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <LocalizedText messageKey="action.edit" />
          </button>

          <button
            type="button"
            onClick={() => {
              void onDeleteSession();
            }}
            disabled={
              deletingSession ||
              isLoading ||
              sessionsLoading ||
              !selectedReportId
            }
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deletingSession
              ? locale === "mn"
                ? "Устгаж байна…"
                : locale === "fr"
                  ? "Suppression…"
                  : "Deleting…"
              : locale === "mn"
                ? "Run устгах"
                : locale === "fr"
                  ? "Supprimer Run"
                  : "Delete Run"}
          </button>

          <button
            onClick={onPrint}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <LocalizedText messageKey="action.print" />
          </button>
        </>
      )}

      {isEditing && (
        <>
          <button
            onClick={onCancel}
            disabled={isSaving}
            className="
                  rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm
                  hover:bg-slate-300
                  disabled:cursor-not-allowed disabled:opacity-60
                "
          >
            <LocalizedText messageKey="action.cancel" />
          </button>

          <button
            onClick={() => {
              void onSave().catch(() => {
                // The error is shown from the hook state.
              });
            }}
            disabled={isSaving || !sourcesReady}
            className="
                  rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm
                  hover:bg-green-700
                  disabled:cursor-not-allowed disabled:bg-slate-300
                "
          >
            {isSaving ? (
              labels.saving
            ) : (
              <LocalizedText messageKey="action.save" />
            )}
          </button>
        </>
      )}
    </div>
  );
}
