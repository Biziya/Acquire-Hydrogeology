import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { buildWellTimeline } from "../../utils/wellTimeline.ts";

/** Read-only project chronology, outside the fixed-size A4 print sheet. */
export function WellTimeline({
  drillingEndDateTime,
  airliftDate,
  isLoading,
  hasError,
}: {
  drillingEndDateTime: string | null | undefined;
  airliftDate: string | null | undefined;
  isLoading: boolean;
  hasError: boolean;
}) {
  const { t } = useTranslation();
  const milestones = buildWellTimeline({ drillingEndDateTime, airliftDate });

  return (
    <section className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] p-4 print:hidden" aria-label={t("timeline.title")}>
      <h3 className="text-[14px] font-semibold text-[var(--color-ink)]">{t("timeline.title")}</h3>
      <p className="mt-1 text-[12px] text-[var(--color-ink-muted)]">{t("timeline.explanation")}</p>
      {isLoading && <p className="mt-2 text-[12px] text-[var(--color-ink-muted)]">{t("timeline.loading")}</p>}
      {hasError && <p className="mt-2 text-[12px] text-[var(--color-danger)]">{t("timeline.loadError")}</p>}
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {milestones.map(({ key, date }) => (
          <li key={key} className="rounded-md border border-[var(--color-rule)] p-3">
            <div className="text-[12px] font-semibold text-[var(--color-ink)]">{t(`timeline.${key}`)}</div>
            <div className="mt-1 text-[12px] tabular-nums text-[var(--color-ink-muted)]">
              {isLoading || hasError ? "—" : date ?? t("timeline.notRecorded")}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
