import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { Link } from "react-router-dom";

/*
 * The full-page panels the Completion Instruction shows instead of the
 * sheet while it cannot draw one.
 */

/*
 * No drillhole selected.
 */
export function CompletionInstructionNoHole() {
  return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-amber-900">
            <LocalizedText messageKey="ui.noDrillholeSelected" /></h1>

          <p className="mt-2 text-sm text-amber-700">
            <LocalizedText messageKey="ui.selectAndApplyADrillholeFromThe" /></p>

          <Link
            to="/general-info"
            className="
              mt-4 inline-flex rounded-lg bg-slate-900
              px-4 py-2 text-sm font-semibold text-white
              shadow-sm hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="generalInfo.goToGeneralInfo" /></Link>
        </div>
      </div>
  );
}

/*
 * Loading state.
 */
export function CompletionInstructionLoading({ holeId }: { holeId: string }) {
  return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-6 text-center text-sm font-medium text-blue-700">
          <LocalizedText messageKey="dynamic.loadingCompletion" params={{ holeId: holeId }} />
        </div>
      </div>
  );
}

/*
 * API or reference-data error.
 */
export function CompletionInstructionLoadError({ error }: { error: string }) {
  return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-red-900">
            <LocalizedText messageKey="ui.unableToLoadCompletionInstruction" /></h1>

          <p className="mt-2 text-sm text-red-700">{error}</p>

          <Link
            to="/general-info"
            className="
              mt-4 inline-flex rounded-lg bg-slate-900
              px-4 py-2 text-sm font-semibold text-white
              shadow-sm hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="ui.backToGeneralInfo" /></Link>
        </div>
      </div>
  );
}

/*
 * Tubing data is required because the Completion
 * report uses its tubing intervals.
 */
export function CompletionInstructionNoTubing({ holeId }: { holeId: string }) {
  const { t } = useTranslation();

  return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-amber-900">
            <LocalizedText messageKey="ui.tubingInstructionNotFound" /></h1>

          <p className="mt-2 text-sm text-amber-700">
            {t("dynamic.completionRequiresTubing", { holeId: holeId })}
          </p>

          <Link
            to={`/tubing-instruction/${holeId}`}
            className="
              mt-4 inline-flex rounded-lg bg-slate-900
              px-4 py-2 text-sm font-semibold text-white
              shadow-sm hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="ui.goToTubingInstruction" /></Link>
        </div>
      </div>
  );
}

/*
 * Completion record not found.
 */
export function CompletionInstructionNotFound({
  holeId,
  onStartNew,
}: {
  holeId: string;
  onStartNew: () => void;
}) {
  return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">
            <LocalizedText messageKey="ui.completionInstructionNotFound" /></h1>

          <p className="mt-2 text-sm text-slate-600">
            <LocalizedText messageKey="dynamic.completionMissingDetail" params={{ holeId: holeId }} />
          </p>

          <button
            onClick={onStartNew}
            className="
              mt-4 inline-flex rounded-lg bg-slate-900
              px-4 py-2 text-sm font-semibold text-white
              shadow-sm hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="ui.startANewCompletionInstruction" /></button>
        </div>
      </div>
  );
}

/*
 * Mapper failed to create the report.
 */
export function CompletionInstructionReportUnavailable() {
  return (
      <div className="min-h-screen bg-slate-100 p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm font-medium text-red-700">
          <LocalizedText messageKey="ui.unableToPrepareTheCompletionInstructionReport" /></div>
      </div>
  );
}
