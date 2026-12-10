import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { Button } from "#shared/ui/Button.tsx";
import type { Project } from "#shared/types/common.types.ts";

import { SummaryWellPicker } from "./SummaryWellPicker";
import { ALL_PROJECTS, type SummaryFilters } from "../hooks/useSummaryFilters";

type SummaryFilterBarProps = {
  filters: SummaryFilters;
  projects: Project[];
  isProjectsLoading: boolean;
  isAcrossProjects: boolean;
  isBusy: boolean;
  rowCount: number;
  reload: () => void;
  handleExportCsv: () => void;
};

/** The Summary page's sticky header: scope, filters, picker and actions. */
export function SummaryFilterBar({
  filters,
  projects,
  isProjectsLoading,
  isAcrossProjects,
  isBusy,
  rowCount,
  reload,
  handleExportCsv,
}: SummaryFilterBarProps) {
  const { t } = useTranslation();
  const {
    scope,
    setScope,
    setCampaignFilter,
    setHoleTypeFilter,
    progressFilter,
    setProgressFilter,
    wellIdSearch,
    setWellIdSearch,
    minFinalDepth,
    setMinFinalDepth,
    maxFinalDepth,
    setMaxFinalDepth,
    depthBounds,
    campaignChoices,
    effectiveCampaign,
    typeChoices,
    effectiveTypeFilter,
    available,
    selectedIds,
    setChosenIds,
  } = filters;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-rule)] bg-[var(--color-sheet)]/95 backdrop-blur print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h1 className="text-[15px] font-semibold leading-none text-[var(--color-ink)]">
            <LocalizedText messageKey="nav.overview" /></h1>

          <p className="mt-1.5 text-[12px] leading-none text-[var(--color-ink-muted)]">
            <LocalizedText messageKey="ui.wellsSideBySideReadFromThe" /></p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-[12px] text-[var(--color-ink-muted)]">
            Project
            <select
              value={scope}
              onChange={(event) => setScope(event.target.value)}
              disabled={isProjectsLoading}
              className="
                h-9 rounded-md border border-[var(--color-rule)]
                bg-[var(--color-sheet)] px-2 text-sm
                text-[var(--color-ink)]
                focus:border-[var(--color-accent)]
                disabled:cursor-not-allowed
              "
            >
              {projects.length === 0 && <option value=""><LocalizedText messageKey="ui.noProjects" /></option>}

              {projects.length > 0 && (
                <option value={ALL_PROJECTS}><LocalizedText messageKey="ui.allProjects" /></option>
              )}

              {projects.map((item) => (
                <option key={item.projectId} value={item.projectId}>
                  {item.projectId}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-[12px] text-[var(--color-ink-muted)]">
            Campaign
            <select
              value={effectiveCampaign}
              onChange={(event) => setCampaignFilter(event.target.value)}
              disabled={isProjectsLoading || campaignChoices.length === 0}
              className="
                h-9 rounded-md border border-[var(--color-rule)]
                bg-[var(--color-sheet)] px-2 text-sm
                text-[var(--color-ink)]
                focus:border-[var(--color-accent)]
                disabled:cursor-not-allowed disabled:opacity-50
              "
            >
              <option value=""><LocalizedText messageKey="ui.allCampaigns" /></option>

              {campaignChoices.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-[12px] text-[var(--color-ink-muted)]">
            Hole type
            <select
              value={effectiveTypeFilter}
              onChange={(event) => setHoleTypeFilter(event.target.value)}
              disabled={isProjectsLoading || typeChoices.length === 0}
              className="
                h-9 rounded-md border border-[var(--color-rule)]
                bg-[var(--color-sheet)] px-2 text-sm
                text-[var(--color-ink)]
                focus:border-[var(--color-accent)]
                disabled:cursor-not-allowed disabled:opacity-50
              "
            >
              <option value=""><LocalizedText messageKey="ui.allTypes" /></option>

              {typeChoices.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-[12px] text-[var(--color-ink-muted)]">
            Progress
            <select
              value={progressFilter}
              onChange={(event) => setProgressFilter(event.target.value)}
              disabled={isProjectsLoading}
              className="
                h-9 rounded-md border border-[var(--color-rule)]
                bg-[var(--color-sheet)] px-2 text-sm
                text-[var(--color-ink)]
                focus:border-[var(--color-accent)]
                disabled:cursor-not-allowed disabled:opacity-50
              "
            >
              <option value=""><LocalizedText messageKey="ui.anyProgress" /></option>
              <option value="in-progress"><LocalizedText messageKey="ui.beingDrilled" /></option>
              <option value="not-started"><LocalizedText messageKey="ui.notStarted" /></option>
              <option value="finished"><LocalizedText messageKey="ui.finished" /></option>
              {/*
                An end date with no start. Rare, contradictory, and
                worth being able to find rather than hiding among
                the finished holes.
              */}
              <option value="unknown"><LocalizedText messageKey="ui.datesUnclear" /></option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-[12px] text-[var(--color-ink-muted)]">
            Well ID
            <input
              type="search"
              value={wellIdSearch}
              onChange={(event) => setWellIdSearch(event.target.value)}
              placeholder={t("ui.anyPartOfTheId")}
              disabled={isProjectsLoading}
              className="
                h-9 w-44 rounded-md border border-[var(--color-rule)]
                bg-[var(--color-sheet)] px-2 text-sm
                text-[var(--color-ink)]
                focus:border-[var(--color-accent)]
                disabled:cursor-not-allowed disabled:opacity-50
              "
            />
          </label>

          <label className="flex items-center gap-2 text-[12px] text-[var(--color-ink-muted)]">
            {t("summary.minFinalDepth")}
            <input
              type="number"
              min="0"
              step="any"
              value={minFinalDepth}
              onChange={(event) => setMinFinalDepth(event.target.value)}
              aria-invalid={
                !depthBounds.valid &&
                (depthBounds.reason === "minimum" || depthBounds.reason === "range") || undefined
              }
              className="h-9 w-24 rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] px-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] aria-[invalid=true]:border-[var(--color-danger)]"
            />
          </label>

          <label className="flex items-center gap-2 text-[12px] text-[var(--color-ink-muted)]">
            {t("summary.maxFinalDepth")}
            <input
              type="number"
              min="0"
              step="any"
              value={maxFinalDepth}
              onChange={(event) => setMaxFinalDepth(event.target.value)}
              aria-invalid={
                !depthBounds.valid &&
                (depthBounds.reason === "maximum" || depthBounds.reason === "range") || undefined
              }
              className="h-9 w-24 rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] px-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] aria-[invalid=true]:border-[var(--color-danger)]"
            />
          </label>

          <SummaryWellPicker
            available={available}
            selectedIds={selectedIds}
            onChange={setChosenIds}
            showProject={isAcrossProjects}
            disabled={available.length === 0}
          />

          <Button variant="quiet" onClick={reload} disabled={isBusy}>
            <LocalizedText messageKey="ui.refresh" /></Button>

          {/*
            The export covers the rows on screen, not the whole
            selection: reading every hole of a large campaign to
            build a file would be the very thing paging is here to
            avoid. The count says so rather than leaving the user to
            discover it in Excel.
          */}
          <Button
            variant="secondary"
            onClick={handleExportCsv}
            disabled={rowCount === 0}
            title={t("ui.exportsTheWellsCurrentlyShown")}
          >
            Export {rowCount} row{rowCount === 1 ? "" : "s"}
          </Button>

          <Button
            variant="quiet"
            onClick={() => window.print()}
            disabled={rowCount === 0}
          >
            <LocalizedText messageKey="action.print" /></Button>
        </div>
      </div>
    </header>
  );
}
