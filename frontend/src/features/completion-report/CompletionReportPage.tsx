import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";

import { PageStates } from "#shared/ui/PageStates.tsx";
import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import { CompletionReportSheet } from "./CompletionReportSheet";
import { Button, ButtonLink } from "#shared/ui/Button.tsx";
import { useCompletionReportData } from "./useCompletionReportData";

export function CompletionReportPage() {
  const {
    t,
    hole,
    sheetData,
    isLogLoading,
    isLogMissing,
    logError,
    inputReportError,
    tubingError,
  } = useCompletionReportData();

  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Completion Report - ${hole?.holeId ?? ""}`,
  });

  return (
    <div className="min-h-screen bg-[var(--color-page)] p-6">
      {/* The same header the instruction sheets use. */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-[15px] font-semibold leading-none text-[var(--color-ink)]">
            <LocalizedText messageKey="ui.completionReport" /></h1>

          <p className="mt-1.5 text-[12px] leading-none text-[var(--color-ink-muted)]">
            {hole?.holeId ?? "No drillhole applied"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/general-info" size="sm">
            <LocalizedText messageKey="nav.generalInfo" /></ButtonLink>

          <ButtonLink to="/log-completion" size="sm">
            <LocalizedText messageKey="nav.logCompletion" /></ButtonLink>

          <ButtonLink to="/final-report" size="sm">
            <LocalizedText messageKey="nav.finalReport" /></ButtonLink>

          <Button size="sm" variant="quiet" onClick={handlePrint}>
            <LocalizedText messageKey="action.print" /></Button>
        </div>
      </div>

      <PageStates
        hasHole={Boolean(hole)}
        isLoading={isLogLoading}
        error={logError}
        isMissing={isLogMissing}
        missingTitle={`No completion log for ${hole?.holeId ?? ""} yet`}
        missingTitleKey="dynamic.noCompletionLog"
        missingTitleParams={{ holeId: hole?.holeId ?? "" }}
        subject="completion report"
      />

      {!logError && (inputReportError || tubingError) && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {inputReportError
            ? t("dynamic.completionReportLoggingUnavailable")
            : t("dynamic.completionReportScreenUnavailable")}
        </div>
      )}

      {/*
        The sheet IS the page.

        It used to sit off screen as a print-only view while the page
        showed a scrolling analysis beside it: two documents for one
        report, and the one on screen looked nothing like the workbook.

        It is still guarded, because an empty sheet drawn under an
        error message reads as real data (TC-CR-801).
      */}
      {hole && !isLogMissing && !isLogLoading && !logError && (
      <div className="flex justify-center pb-8">
        <CompletionReportSheet data={sheetData} printRef={printRef} />
      </div>
      )}
    </div>
  );
}
