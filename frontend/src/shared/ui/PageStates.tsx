import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { MessageKey } from "#shared/i18n/messages/en.ts";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
type Props = {
  hasHole: boolean;
  isLoading: boolean;
  error: string | null;
  isMissing: boolean;
  missingTitle: string;
  missingTitleKey?: MessageKey;
  missingTitleParams?: Record<string, string | number>;
  subject: string;
  /** Omitted on derived pages, which have nothing of their own to create. */
  onStartNew?: () => void;
};

/**
 * The no-hole / loading / error / nothing-recorded-yet states shared by the
 * sheet pages.
 *
 * "Nothing recorded yet" is deliberately not an error: the API returns 404
 * for a hole whose sheet has never been started, and the page should offer to
 * start one rather than dead-end.
 */
export function PageStates({
  hasHole,
  isLoading,
  error,
  isMissing,
  missingTitle,
  missingTitleKey,
  missingTitleParams,
  subject,
  onStartNew,
}: Props) {
  const { t } = useTranslation();
  // Keep the caller's subject codes distinct from the displayed translation.
  const subjectKey: Record<string, MessageKey> = {
    "completion report": "dynamic.subjectCompletionReport",
    "final report": "dynamic.subjectFinalReport",
    "input report": "dynamic.subjectInputReport",
    "completion log": "dynamic.subjectCompletionLog",
  };
  const localizedSubject = subjectKey[subject] ? t(subjectKey[subject]) : subject;
  return (
    <>
      {!hasHole && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <LocalizedText messageKey="dynamic.missingPage" params={{ subject: localizedSubject }} />
        </div>
      )}

      {hasHole && isLoading && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          <LocalizedText messageKey="dynamic.loadingPage" params={{ subject: localizedSubject }} />
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {hasHole && !isLoading && isMissing && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h3 className="text-lg font-semibold text-slate-700">
            {missingTitleKey ? t(missingTitleKey, missingTitleParams) : missingTitle}
          </h3>

          {onStartNew ? (
            <>
              <p className="mt-2 text-sm text-slate-500">
                <LocalizedText messageKey="ui.startABlankSheetItIsSaved" /></p>

              <button
                onClick={onStartNew}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
              >
                <LocalizedText messageKey="ui.startANewSheet" /></button>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              <LocalizedText messageKey="ui.thisPageIsCalculatedFromOtherSheets" /></p>
          )}
        </div>
      )}
    </>
  );
}
