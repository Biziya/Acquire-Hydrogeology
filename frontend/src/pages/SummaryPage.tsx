import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useEffect, useMemo, useState } from "react";

import { useReference } from "#shared/hooks/useReference.ts";
import { useSummary, type SummaryTarget } from "../hooks/useSummary";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";

import { Button } from "#shared/ui/Button.tsx";
import { StatusBanner, EmptyState } from "#shared/ui/StatusBanner.tsx";
import { SummaryWellPicker } from "../components/summary/SummaryWellPicker";

import {
  buildHoleOptions,
  campaignNames,
  filterHoleOptions,
  holeTypeNames,
  usableFilter,
} from "#shared/utils/holeOptions.ts";

import {
  SUMMARY_COLUMNS,
  SUMMARY_GROUPS,
  toSummaryCsv,
} from "../utils/summaryColumns";

import { EMPTY } from "#shared/utils/format.ts";

import { Pagination } from "#shared/ui/Pagination.tsx";
import {
  clampPage,
  DEFAULT_PAGE_SIZE,
  pageOf,
} from "#shared/utils/pagination.ts";

import type { SummaryReference } from "../utils/summaryRow";
import { Link, useNavigate } from "react-router-dom";
import { overviewProgressCounts } from "../utils/overviewMetrics.ts";
import { WellDataPresenceTable } from "../components/summary/WellDataPresenceTable";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { filterByDepthBounds, parseDepthBounds } from "../utils/summaryDepthFilter.ts";
import { fetchGeneralInfo } from "#features/general-info/api.ts";
import {
  ANY_PROGRESS,
  filterByHoleId,
  filterByProgress,
} from "../utils/holeProgress.ts";

/**
 * The campaign-wide tracker, the workbook's "following" sheet.
 *
 * Every other page in this app is scoped to one hole. This is the one
 * view across them all: one row per well, grouped the way the workbook
 * groups its columns, built by reading the six per-hole sheets the app
 * already stores rather than by anyone retyping them.
 *
 * The scope is a project, several projects or all of them, and within
 * that the wells are picked individually - comparing four holes out of
 * a hundred is as common a question as reporting a whole campaign.
 */

/** The value the project box uses for "every project". */
const ALL_PROJECTS = "\u0000all";

/**
 * The hole type the page opens on.
 *
 * Reading six sheets for every hole of a campaign is a lot of requests
 * to fire before the user has said what they are after, and these are
 * the holes the sheet is mostly about. "All types" is one click away,
 * and a project with none of these falls back to all types rather than
 * showing an empty table.
 */
const DEFAULT_HOLE_TYPE = "Technology";

/** Alternating tints so a group of columns reads as one block. */
const GROUP_TINTS = ["bg-[var(--color-sheet-sunken)]", "bg-white"] as const;

export function SummaryPage() {
  const { t } = useTranslation();
  const {
    projects,
    rigs,
    subcontractors,
    suppliers,
    screenMaterials,
    gravelSizes,
    clayPlugTypes,
    completionPhases,
    diameters,
    tubingSizes,

    isProjectsLoading,
    isReferenceLoading,
    projectsError,
    referenceError,
    reloadProjects,
  } = useReference();

  // Overview always opens across all projects, irrespective of the applied borehole.
  // The user can still choose one project explicitly from the filter.
  const appliedHole = useSelectedHoleStore((state) => state.hole);

  const [scope, setScope] = useState<string>(ALL_PROJECTS);

  const [campaignFilter, setCampaignFilter] = useState("");
  const [holeTypeFilter, setHoleTypeFilter] = useState(DEFAULT_HOLE_TYPE);

  /*
   * Both of these read the hole record, not the six sheets, so they
   * narrow the whole campaign rather than the page on screen. Anything
   * derived from a sheet could only filter the rows already fetched,
   * which is not what "show me the holes we are working on" means.
   */
  const [progressFilter, setProgressFilter] = useState(ANY_PROGRESS);
  const [wellIdSearch, setWellIdSearch] = useState("");
  const [minFinalDepth, setMinFinalDepth] = useState("");
  const [maxFinalDepth, setMaxFinalDepth] = useState("");
  const depthBounds = useMemo(
    () => parseDepthBounds(minFinalDepth, maxFinalDepth),
    [minFinalDepth, maxFinalDepth],
  );
  const depthError = depthBounds.valid
    ? null
    : t(
        depthBounds.reason === "minimum"
          ? "summary.invalidMinimumDepth"
          : depthBounds.reason === "maximum"
            ? "summary.invalidMaximumDepth"
            : "summary.reversedDepthRange",
      );

  /** Every hole in the chosen projects, before the type filter. */
  const inScope = useMemo(() => {
    const projectsInScope =
      scope === ALL_PROJECTS
        ? projects
        : projects.filter((project) => project.projectId === scope);

    return buildHoleOptions(projectsInScope);
  }, [projects, scope]);

  /*
   * The three filters cascade: the project decides which campaigns
   * exist, and the campaign decides which hole types do. Each list is
   * built from what the ones above it leave, so no combination can be
   * chosen that matches nothing.
   */
  const campaignChoices = useMemo(() => campaignNames(inScope), [inScope]);

  const effectiveCampaign = usableFilter(campaignFilter, campaignChoices);

  const withinCampaign = useMemo(
    () => filterHoleOptions(inScope, { campaign: effectiveCampaign }),
    [inScope, effectiveCampaign],
  );

  const typeChoices = useMemo(
    () => holeTypeNames(withinCampaign),
    [withinCampaign],
  );

  /*
   * A default that matches nothing would read as a broken page, so it
   * gives way to every type when what is in scope has none of it.
   */
  const effectiveTypeFilter = usableFilter(holeTypeFilter, typeChoices);

  const available = useMemo<SummaryTarget[]>(
    () =>
      /*
       * Applied here, before the page is cut, so a filter searches
       * every hole in scope and the pager follows what it leaves.
       */
      filterByDepthBounds(
        filterByHoleId(
          filterByProgress(
            filterHoleOptions(withinCampaign, {
              holeTypeName: effectiveTypeFilter,
            }),
            progressFilter,
          ),
          wellIdSearch,
        ),
        depthBounds,
      ).sort(
        (first, second) =>
          first.project.projectId.localeCompare(second.project.projectId) ||
          first.hole.holeId.localeCompare(second.hole.holeId),
      ),
    [withinCampaign, effectiveTypeFilter, progressFilter, wellIdSearch, depthBounds],
  );

  /*
   * Null means "everything in scope", which is different from an empty
   * set. Without the distinction a fresh scope would start with no
   * wells chosen and the page would look broken until you opened the
   * picker.
   */
  const overviewCounts = useMemo(() => overviewProgressCounts(available), [available]);

  const [chosenIds, setChosenIds] = useState<Set<string> | null>(null);

  // Changing any filter starts again with everything it leaves.
  useEffect(() => {
    setChosenIds(null);
    setPage(1);
  }, [scope, effectiveCampaign, effectiveTypeFilter, progressFilter, wellIdSearch, minFinalDepth, maxFinalDepth]);

  const selectedIds = useMemo(
    () => chosenIds ?? new Set(available.map((target) => target.hole.holeId)),
    [chosenIds, available],
  );

  const targets = useMemo(
    () => available.filter((target) => selectedIds.has(target.hole.holeId)),
    [available, selectedIds],
  );

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  /*
   * Only the page being looked at is read. Each hole costs six
   * requests, so against a campaign of ten thousand holes the
   * unpaged version was sixty thousand requests to draw one screen.
   */
  const safePage = clampPage(page, targets.length, pageSize);

  const pageTargets = useMemo(
    () => pageOf(targets, safePage, pageSize),
    [targets, safePage, pageSize],
  );

  const reference: SummaryReference = useMemo(
    () => ({
      rigs,
      subcontractors,
      suppliers,
      screenMaterials,
      gravelSizes,
      clayPlugTypes,
      completionPhases,
      diameters,
      tubingSizes,
    }),
    [
      rigs,
      subcontractors,
      suppliers,
      screenMaterials,
      gravelSizes,
      clayPlugTypes,
      completionPhases,
      diameters,
      tubingSizes,
    ],
  );

  const { rows, isLoading, error, progress, reload } = useSummary(
    pageTargets,
    reference,
  );

  const setSelection = useSelectedHoleStore((state) => state.setSelection);
  const navigate = useNavigate();

  /** The hole a row stands for, by the id the row carries. */
  const targetByWellId = useMemo(
    () => new Map(pageTargets.map((target) => [target.hole.holeId, target])),
    [pageTargets],
  );

  /*
   * Applying a hole from the Summary, the same way General Info's own
   * picker does: read the sheet, then put project, hole and sheet in
   * the store together.
   *
   * The sheet has to be fetched rather than taken from the summary
   * row. A row is a flattened read of six sheets and is not the
   * GeneralInfo record the rest of the app edits, and every page
   * behind this one reads that record from the store.
   *
   * A hole with no sheet yet is still worth applying - that is what
   * General Info is for - so a null reply is carried through as an
   * empty sheet rather than refused.
   */
  async function applyHole(wellId: string) {
    const target = targetByWellId.get(wellId);
    if (!target) return;

    try {
      const sheet = await fetchGeneralInfo(target.hole.holeId);

      setSelection(
        target.project,
        target.hole,
        sheet ?? {
          id: "",
          projectId: target.project.projectId,
          drillHoleId: target.hole.holeId,
        },
      );

      navigate("/general-info");
    } catch (error) {
      // Staying put with the old selection beats a half-applied hole.
      console.error("Could not apply the hole from the summary:", error);
    }
  }

  const isAcrossProjects = scope === ALL_PROJECTS;

  /** Wells whose annulus could not be measured, so Theoretical is blank. */
  const missingGeometry = useMemo(
    () =>
      rows
        .filter((row) => !row.hasAnnulusGeometry)
        .map((row) => row.wellId),
    [rows],
  );

  function handleExportCsv() {
    /*
     * A BOM so Excel opens the file as UTF-8. Without it the Mongolian
     * material names in the reference lists arrive as mojibake, which
     * is the commonest complaint about CSV exports here.
     */
    const blob = new Blob(["\uFEFF", toSummaryCsv(rows)], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Summary - ${
      isAcrossProjects ? "all projects" : scope || "project"
    }${effectiveCampaign ? ` - ${effectiveCampaign}` : ""}${
      effectiveTypeFilter ? ` - ${effectiveTypeFilter}` : ""
    }.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  const isBusy = isLoading || isProjectsLoading || isReferenceLoading;

  const groupHeaders = useMemo(
    () =>
      SUMMARY_GROUPS.map((group, index) => ({
        label: group.label,
        span: group.columns.length,
        tint: GROUP_TINTS[index % GROUP_TINTS.length],
      })),
    [],
  );

  /** The tint each flattened column inherits from its group. */
  const columnTints = useMemo(
    () =>
      SUMMARY_GROUPS.flatMap((group, index) =>
        group.columns.map(() => GROUP_TINTS[index % GROUP_TINTS.length]),
      ),
    [],
  );

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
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
              disabled={rows.length === 0}
              title={t("ui.exportsTheWellsCurrentlyShown")}
            >
              Export {rows.length} row{rows.length === 1 ? "" : "s"}
            </Button>

            <Button
              variant="quiet"
              onClick={() => window.print()}
              disabled={rows.length === 0}
            >
              <LocalizedText messageKey="action.print" /></Button>
          </div>
        </div>
      </header>

      <div className="px-4 py-5 sm:px-6">
        {/* Counts use the same filtered collar list as the table. They do not
            imply that all detail sheets have been loaded or validated. */}
        <section aria-label={t("nav.overview")} className="mb-5 print:hidden">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--color-ink)]">
                {t("nav.overview")}
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)]">
                {t("dynamic.summarySelectedWells", { selected: targets.length, total: overviewCounts.total })}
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
              { label: t("dynamic.summarySelectedWells", { selected: overviewCounts.total, total: inScope.length }), value: overviewCounts.total },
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
        {depthError && (
          <StatusBanner tone="warning">{depthError}</StatusBanner>
        )}

        {projectsError && (
          <StatusBanner
            tone="error"
            action={{ label: t("dynamic.referenceTryAgain"), onClick: reloadProjects }}
          >
            {projectsError}
          </StatusBanner>
        )}

        {referenceError && (
          <StatusBanner tone="error">{referenceError}</StatusBanner>
        )}

        {error && (
          <StatusBanner
            tone="error"
            action={{ label: t("dynamic.referenceTryAgain"), onClick: reload }}
          >
            {error}
          </StatusBanner>
        )}

        {/*
          Rows appear as they arrive, so a long selection is readable
          from the first well rather than after the last.
        */}
        {isLoading && progress.total > 0 && (
          <StatusBanner tone="info">
            {t("dynamic.summaryReading", { completed: progress.completed, total: progress.total })}
          </StatusBanner>
        )}

        {targets.length > 0 && (
          <div className="mb-3">
            <Pagination
              total={targets.length}
              page={safePage}
              pageSize={pageSize}
              onChangePage={setPage}
              onChangePageSize={(next) => {
                setPageSize(next);
                setPage(1);
              }}
              noun="well"
              disabled={isBusy}
            />
          </div>
        )}

        {!isBusy && targets.length === 0 && (
          <EmptyState title={t("ui.noWellsChosen")}>
            {available.length === 0
              ? "This project has no drillholes. Add one before the summary can report anything."
              : "Open the well picker and choose at least one well."}
          </EmptyState>
        )}

        {rows.length > 0 && (
          <WellDataPresenceTable holeIds={rows.map((row) => row.wellId)} />
        )}

        {rows.length > 0 && (
          <div className="overflow-auto rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] print:overflow-visible print:rounded-none print:border-0">
            <table className="border-collapse text-[11px] tabular">
              <thead>
                {/* Group row, mirroring the workbook's merged headers. */}
                <tr>
                  {groupHeaders.map((group) => (
                    <th
                      key={group.label}
                      colSpan={group.span}
                      className={`
                        sticky top-0 z-20 whitespace-nowrap
                        border border-[var(--color-rule)]
                        px-2 py-1.5 text-center text-[11px] font-bold
                        text-[var(--color-ink)]
                        ${group.tint}
                      `}
                    >
                      {group.label}
                    </th>
                  ))}
                </tr>

                <tr>
                  {SUMMARY_COLUMNS.map((column, index) => (
                    <th
                      key={column.key}
                      className={`
                        sticky top-[29px] z-20 whitespace-nowrap
                        border border-[var(--color-rule)]
                        px-2 py-1.5 text-[10px] font-semibold
                        text-[var(--color-ink-muted)]
                        ${column.align === "right" ? "text-right" : "text-left"}
                        ${columnTints[index]}
                      `}
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => {
                  /*
                   * A hole whose only record is its identity reads as a
                   * well where nothing has happened, which is usually
                   * true and worth showing quietly rather than loudly.
                   */
                  const hasAnySheet = Object.values(row.present).some(Boolean);

                  return (
                    <tr
                      key={row.wellId}
                      className={`
                        hover:bg-[var(--color-accent-soft)]
                        ${hasAnySheet ? "" : "text-[var(--color-ink-faint)]"}
                      `}
                    >
                      {SUMMARY_COLUMNS.map((column, index) => {
                        const value = column.value(row);

                        return (
                          <td
                            key={column.key}
                            className={`
                              whitespace-nowrap border border-[var(--color-rule)]
                              px-2 py-1
                              ${column.align === "right" ? "text-right" : "text-left"}
                              ${value === EMPTY ? "text-[var(--color-ink-faint)]" : ""}
                              ${column.key === "wellId" ? "font-semibold text-[var(--color-ink)]" : ""}
                              ${columnTints[index]}
                            `}
                          >
                            {column.key === "wellId" && value !== EMPTY ? (
                              /*
                                A button, not a link: applying a hole is
                                a fetch and a store write, and the route
                                it ends at carries no hole id of its own.
                              */
                              <button
                                type="button"
                                onClick={() => void applyHole(row.wellId)}
                                title={t("dynamic.summaryOpenWell", { wellId: row.wellId })}
                                className="
                                  text-left underline underline-offset-2
                                  hover:text-[var(--color-accent)]
                                  print:no-underline
                                "
                              >
                                {value}
                              </button>
                            ) : (
                              value
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/*
          The Theoretical columns are computed from the annulus between
          the hole and the casing, so a well with neither diameter
          chosen leaves all five blank. That looks like a bug unless
          the page says which wells, and why.
        */}
        {missingGeometry.length > 0 && (
          <StatusBanner tone="info">
            {t("dynamic.summaryMissingGeometry", {
              count: missingGeometry.length,
              wells: missingGeometry.slice(0, 4).join(", "),
              remaining: missingGeometry.length > 4
                ? t("dynamic.summaryMore", { count: missingGeometry.length - 4 })
                : "",
            })}
          </StatusBanner>
        )}

        {rows.length > 0 && (
          <p className="mt-2 text-[11px] text-[var(--color-ink-faint)] print:hidden">
            {t("dynamic.summaryShown", {
              shown: rows.length, total: targets.length,
              campaign: effectiveCampaign ? t("dynamic.summaryCampaign", { campaign: effectiveCampaign }) : "",
              type: effectiveTypeFilter ? t("dynamic.summaryType", { type: effectiveTypeFilter }) : "",
              scope: isAcrossProjects ? t("dynamic.summaryAcrossProjects") : "",
            })}
          </p>
        )}
      </div>
    </div>
  );
}
