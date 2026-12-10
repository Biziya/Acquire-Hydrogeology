import type { InputReportDevelopment } from "../../types/inputReport.types";
import { formatDate, formatTime } from "#shared/utils/format.ts";
import { formatNumber } from "#features/log-completion/utils/completionCalculations.ts";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";

type Props = {
  rows: readonly Omit<InputReportDevelopment, "id" | "inputReportId">[];
  savedCount: number;
  isLoading: boolean;
  error: string | null;
};

/**
 * Read-only projection of the Airlift sheet. Never inserts or updates
 * InputReport.developments: those rows may contain manually recorded
 * column depth and decenter measurements absent from Airlift.
 */
export function AirliftDevelopmentPreview({ rows, savedCount, isLoading, error }: Props) {
  const { t } = useTranslation();

  return (
    <div className="mb-4 rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet-sunken)] p-3">
      <h3 className="text-sm font-semibold text-[var(--color-ink)]">
        {t("inputReport.airliftPreviewTitle")}
      </h3>
      <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
        {t("inputReport.airliftPreviewExplanation")}
      </p>
      {savedCount > 0 && (
        <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
          {t("inputReport.airliftSavedRowsNotice", { count: savedCount })}
        </p>
      )}
      {isLoading ? (
        <p className="mt-3 text-xs" role="status">{t("inputReport.airliftPreviewLoading")}</p>
      ) : error ? (
        <p className="mt-3 text-xs text-red-700" role="alert">
          {t("inputReport.airliftPreviewUnavailable")}
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-3 text-xs text-[var(--color-ink-muted)]">
          {t("inputReport.airliftPreviewEmpty")}
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[650px] text-xs">
            <thead>
              <tr className="border-b border-[var(--color-rule)] text-left">
                <th className="py-2 pr-3 font-medium"><LocalizedText messageKey="sheet.date" /></th>
                <th className="py-2 pr-3 font-medium"><LocalizedText messageKey="sheet.start" /></th>
                <th className="py-2 pr-3 font-medium"><LocalizedText messageKey="sheet.end" /></th>
                <th className="py-2 pr-3 font-medium"><LocalizedText messageKey="ui.type" /></th>
                <th className="py-2 pr-3 font-medium"><LocalizedText messageKey="ui.pressureBar" /></th>
                <th className="py-2 pr-3 font-medium"><LocalizedText messageKey="ui.flowM3H" /></th>
                <th className="py-2 font-medium"><LocalizedText messageKey="ui.waterQuality" /></th>
                <th className="py-2 font-medium"><LocalizedText messageKey="ui.ecMSCm" /></th>
                <th className="py-2 font-medium"><LocalizedText messageKey="ui.ph" /></th>
                <th className="py-2 font-medium"><LocalizedText messageKey="ui.temperatureC" /></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-b border-[var(--color-rule)] last:border-0">
                  <td className="py-2 pr-3">{formatDate(row.date)}</td>
                  <td className="py-2 pr-3">{formatTime(row.startTime)}</td>
                  <td className="py-2 pr-3">{formatTime(row.endTime)}</td>
                  <td className="py-2 pr-3">{row.developmentType || "—"}</td>
                  <td className="py-2 pr-3 tabular-nums">{formatNumber(row.pressureBar)}</td>
                  <td className="py-2 pr-3 tabular-nums">{formatNumber(row.flowRateM3h)}</td>
                  <td className="py-2">{row.waterQuality || "—"}</td>
                  <td className="py-2 tabular-nums">{formatNumber(row.ecMsCm)}</td>
                  <td className="py-2 tabular-nums">{formatNumber(row.ph)}</td>
                  <td className="py-2 tabular-nums">{formatNumber(row.temperatureC)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
