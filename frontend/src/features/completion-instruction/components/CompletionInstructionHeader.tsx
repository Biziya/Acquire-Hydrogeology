import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { Link } from "react-router-dom";
import { isReamingApplicable } from "#shared/utils/reamingVisibility.ts";

type CompletionInstructionHeaderProps = {
  holeId: string;
  isReaming: boolean | null | undefined;
  isSaving: boolean;
  onPrint: () => void;
};

/** Page title, links to the other instruction sheets, and Print. */
export function CompletionInstructionHeader({
  holeId,
  isReaming,
  isSaving,
  onPrint: handlePrint,
}: CompletionInstructionHeaderProps) {
  const { t } = useTranslation();

  return (
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            <LocalizedText messageKey="ui.completionInstruction" /></h1>

          <p className="text-sm text-slate-500">
            {t("dynamic.completionEditingDetail", { holeId: holeId })}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/general-info"
            className="
              rounded-lg bg-slate-200 px-4 py-2
              text-sm font-semibold text-slate-700 shadow-sm
              hover:bg-slate-300
            "
          >
            <LocalizedText messageKey="ui.backToGeneralInfo" /></Link>
          <Link
            to={`/drilling-instruction/${holeId}`}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <LocalizedText messageKey="ui.drillingInstruction" /></Link>

          {/*
            Only where the hole is actually reamed. An unreamed hole
            has no reaming sheet - the page itself now refuses to draw
            one - so offering the button just leads to a dead end.
            Same helper as the sidebar and General Info, so all three
            agree.
          */}
          {isReamingApplicable(isReaming) && (
            <Link
              to={`/reaming-instruction/${holeId}`}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
            >
              <LocalizedText messageKey="ui.reamingInstruction" /></Link>
          )}

          <Link
            to={`/tubing-instruction/${holeId}`}
            className="rounded-lg bg-yellow-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-yellow-700"
          >
            <LocalizedText messageKey="ui.tubingInstruction" /></Link>

          <button
            type="button"
            onClick={handlePrint}
            disabled={isSaving}
            className="
              rounded-lg bg-blue-600 px-4 py-2
              text-sm font-semibold text-white shadow-sm
              hover:bg-blue-700
              disabled:cursor-not-allowed
              disabled:bg-blue-300
            "
          >
            <LocalizedText messageKey="action.print" /></button>
        </div>
      </div>
  );
}
