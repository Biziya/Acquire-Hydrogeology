import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { Link } from "react-router-dom";
import type { useReactToPrint } from "react-to-print";

import { isReamingApplicable } from "#shared/utils/reamingVisibility.ts";

interface Props {
  holeId: string;
  isReaming: Parameters<typeof isReamingApplicable>[0];
  validationErrors: string[];
  isSaving: boolean;
  onPrint: ReturnType<typeof useReactToPrint>;
}

/** Page title, links to the sibling instruction sheets, blocking errors and Print. */
export function TubingInstructionHeader({
  holeId,
  isReaming,
  validationErrors,
  isSaving,
  onPrint,
}: Props) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          <LocalizedText messageKey="ui.tubingInstruction" /></h1>

        <p className="text-sm text-slate-500">
          View tubing instruction and edit tubing intervals for{" "}
          <span className="font-semibold text-slate-700">{holeId}</span>.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 print:hidden">
        <Link
          to="/general-info"
          className="
            rounded-lg bg-slate-200 px-4 py-2 text-sm
            font-semibold text-slate-700 shadow-sm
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
          to={`/completion-instruction/${holeId}`}
          className="rounded-lg bg-slate-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-700"
        >
          <LocalizedText messageKey="ui.completionInstruction" /></Link>
        {validationErrors.length > 0 && (
          <ul className="mb-3 space-y-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {validationErrors.map((message) => (
              <li key={message}>
                {message.startsWith("Tubing bottom depth") ? (
                  <a
                    href="#tubing-bottom-depth"
                    className="font-medium underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    {message} — Go to field
                  </a>
                ) : (
                  message
                )}
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={onPrint}
          disabled={isSaving || validationErrors.length > 0}
          className="
            rounded-lg bg-blue-600 px-4 py-2 text-sm
            font-semibold text-white shadow-sm
            hover:bg-blue-700
            disabled:cursor-not-allowed disabled:bg-blue-300
          "
        >
          <LocalizedText messageKey="action.print" /></button>
      </div>
    </div>
  );
}
