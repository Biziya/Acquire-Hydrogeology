import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";

import { StatusBanner, EmptyState } from "#shared/ui/StatusBanner.tsx";
import { Pagination } from "#shared/ui/Pagination.tsx";

import {
  holeFilterSummary,
  projectsWithHoles,
} from "#shared/utils/holeOptions.ts";

import type { Drillhole, Project } from "#shared/types/common.types.ts";
import type { ImportCoverage } from "../hooks/useImportCoverage";

/** The sheets the coverage table reports on. */
const COVERAGE = [
  { key: "generalInfo", label: "General Info" },
  { key: "tubing", label: "Tubing" },
  { key: "completion", label: "Completion" },
  { key: "inputReport", label: "Input Report" },
  { key: "logCompletion", label: "Log Completion" },
  { key: "caliper", label: "Caliper" },
] as const;

type ImportCoverageTableProps = {
  coverage: ImportCoverage;
  projectsError: string | null;
  reloadProjects: () => void;
  openHole: (project: Project, hole: Drillhole) => Promise<void>;
};

/** Every drillhole in the filters, with the sheets each is still missing. */
export function ImportCoverageTable({
  coverage,
  projectsError,
  reloadProjects,
  openHole,
}: ImportCoverageTableProps) {
  const { t } = useTranslation();
  const {
    projectFilter,
    setProjectFilter,
    setCampaignFilter,
    setTypeFilter,
    onlyIncomplete,
    setOnlyIncomplete,
    allOptions,
    campaignChoices,
    effectiveCampaign,
    typeChoices,
    effectiveTypeFilter,
    scopedHoles,
    setPage,
    pageSize,
    setPageSize,
    safePage,
    rows,
    isLoading,
    progress,
    coverageRows,
    holeByWellId,
  } = coverage;

  return (
    <section>
      <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-[13px] font-semibold text-[var(--color-ink)]">
          <LocalizedText messageKey="ui.drillholes" /></h2>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={projectFilter}
            onChange={(event) => setProjectFilter(event.target.value)}
            className="h-9 rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] px-2 text-sm text-[var(--color-ink)]"
          >
            <option value=""><LocalizedText messageKey="ui.allProjects" /></option>
            {projectsWithHoles(allOptions).map((project) => (
              <option key={project.projectId} value={project.projectId}>
                {project.projectId}
              </option>
            ))}
          </select>

          <select
            value={effectiveCampaign}
            onChange={(event) => setCampaignFilter(event.target.value)}
            disabled={campaignChoices.length === 0}
            aria-label={t("ui.campaign")}
            className="h-9 rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] px-2 text-sm text-[var(--color-ink)] disabled:opacity-50"
          >
            <option value=""><LocalizedText messageKey="ui.allCampaigns" /></option>
            {campaignChoices.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={effectiveTypeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            disabled={typeChoices.length === 0}
            className="h-9 rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] px-2 text-sm text-[var(--color-ink)] disabled:opacity-50"
          >
            <option value=""><LocalizedText messageKey="ui.allTypes" /></option>
            {typeChoices.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-[12px] text-[var(--color-ink-muted)]">
            <input
              type="checkbox"
              checked={onlyIncomplete}
              onChange={(event) => setOnlyIncomplete(event.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--color-accent)]"
            />
            Missing data only
          </label>
        </div>
      </div>

      {projectsError && (
        <StatusBanner
          tone="error"
          action={{ label: t("dynamic.referenceTryAgain"), onClick: reloadProjects }}
        >
          {projectsError}
        </StatusBanner>
      )}

      {isLoading && progress.total > 0 && (
        <StatusBanner tone="info">
          {t("dynamic.importChecking", { completed: progress.completed, total: progress.total })}
        </StatusBanner>
      )}

      {!isLoading && scopedHoles.length === 0 && (
        <EmptyState title={t("ui.noDrillholes")}>
          <LocalizedText messageKey="ui.nothingMatchesTheseFilters" /></EmptyState>
      )}

      {scopedHoles.length > 0 && (
        <div className="mb-3">
          <Pagination
            total={scopedHoles.length}
            page={safePage}
            pageSize={pageSize}
            onChangePage={setPage}
            onChangePageSize={(next) => {
              setPageSize(next);
              setPage(1);
            }}
            disabled={isLoading}
          />
        </div>
      )}

      {coverageRows.length > 0 && (
        <div className="overflow-auto rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr>
                <th className="border-b border-[var(--color-rule)] px-3 py-2 text-left font-semibold text-[var(--color-ink-muted)]">
                  <LocalizedText messageKey="ui.hole" /></th>
                <th className="border-b border-[var(--color-rule)] px-3 py-2 text-left font-semibold text-[var(--color-ink-muted)]">
                  <LocalizedText messageKey="sheet.project" /></th>
                <th className="border-b border-[var(--color-rule)] px-3 py-2 text-left font-semibold text-[var(--color-ink-muted)]">
                  <LocalizedText messageKey="ui.type" /></th>

                {COVERAGE.map((column) => (
                  <th
                    key={column.key}
                    className="border-b border-[var(--color-rule)] px-3 py-2 text-center font-semibold text-[var(--color-ink-muted)]"
                  >
                    {column.label}
                  </th>
                ))}

                <th className="border-b border-[var(--color-rule)] px-3 py-2 text-left font-semibold text-[var(--color-ink-muted)]">
                  <LocalizedText messageKey="ui.missing" /></th>
              </tr>
            </thead>

            <tbody>
              {coverageRows.map((row) => {
                const missing = COVERAGE.filter(
                  (column) => !row.present[column.key],
                );

                const target = holeByWellId.get(row.wellId);

                return (
                  <tr
                    key={row.wellId}
                    className="hover:bg-[var(--color-accent-soft)]"
                  >
                    <td className="border-b border-[var(--color-rule)] px-3 py-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          target &&
                          void openHole(target.project, target.hole)
                        }
                        className="font-semibold text-[var(--color-accent)] hover:underline"
                      >
                        {row.wellId}
                      </button>
                    </td>

                    <td className="border-b border-[var(--color-rule)] px-3 py-1.5 text-[var(--color-ink-muted)]">
                      {row.projectId}
                    </td>

                    <td className="border-b border-[var(--color-rule)] px-3 py-1.5 text-[var(--color-ink-muted)]">
                      {row.type ?? "-"}
                    </td>

                    {COVERAGE.map((column) => (
                      <td
                        key={column.key}
                        className="border-b border-[var(--color-rule)] px-3 py-1.5 text-center"
                      >
                        {row.present[column.key] ? (
                          <span
                            title={`${column.label} recorded`}
                            className="text-emerald-600"
                          >
                            ●
                          </span>
                        ) : (
                          <span
                            title={`${column.label} not entered`}
                            className="text-[var(--color-ink-faint)]"
                          >
                            ○
                          </span>
                        )}
                      </td>
                    ))}

                    <td className="border-b border-[var(--color-rule)] px-3 py-1.5 text-[var(--color-ink-muted)]">
                      {missing.length === 0
                        ? "—"
                        : missing.map((m) => m.label).join(", ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {scopedHoles.length > 0 && (
        <p className="mt-2 text-[11px] text-[var(--color-ink-faint)]">
          {holeFilterSummary(scopedHoles.length)}{" "}
          {/*
            "Missing data only" hides rows from the page that has
            already been read; it does not search the pages behind
            it, which would mean reading everything.
          */}
          {t("dynamic.importShowing", { shown: coverageRows.length, read: rows.length })}
        </p>
      )}
    </section>
  );
}
