import { Link } from "react-router-dom";

import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { Drillhole } from "#shared/types/common.types.ts";

type SummaryOverviewProps = {
  appliedHole: Drillhole | null;
  selectedCount: number;
  inScopeCount: number;
  isProjectsLoading: boolean;
  overviewCounts: {
    total: number;
    notStarted: number;
    inProgress: number;
    finished: number;
    unclear: number;
  };
};

/** The progress counts above the table, with the way to the well passport. */
export function SummaryOverview({
  appliedHole,
  selectedCount,
  inScopeCount,
  isProjectsLoading,
  overviewCounts,
}: SummaryOverviewProps) {
  const { t } = useTranslation();

  return (
    <section aria-label={t("nav.overview")} className="mb-5 print:hidden">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-ink)]">
            {t("nav.overview")}
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)]">
            {t("dynamic.summarySelectedWells", { selected: selectedCount, total: overviewCounts.total })}
          </p>
        </div>
        <Link
          to="/well-passport"
          className="rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] px-3 py-2 text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-sheet-sunken)]"
        >
          {t("nav.wellPassport")}
          {appliedHole ? ` · ${appliedHole.holeId}` : ""}
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {([
          { label: t("dynamic.summarySelectedWells", { selected: overviewCounts.total, total: inScopeCount }), value: overviewCounts.total },
          { label: t("ui.notStarted"), value: overviewCounts.notStarted },
          { label: t("ui.beingDrilled"), value: overviewCounts.inProgress },
          { label: t("ui.finished"), value: overviewCounts.finished },
          { label: t("ui.datesUnclear"), value: overviewCounts.unclear },
        ] as const).map((metric) => (
          <div key={metric.label} className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] p-3 sm:p-4">
            <div className="text-xs text-[var(--color-ink-muted)]">{metric.label}</div>
            <div className="mt-2 text-2xl font-semibold tabular-nums text-[var(--color-ink)]">
              {isProjectsLoading ? "—" : metric.value}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
