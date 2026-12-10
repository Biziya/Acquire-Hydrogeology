import { useMemo } from "react";

import { useReference } from "#shared/hooks/useReference.ts";
import { useSummary } from "./hooks/useSummary";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";

import { StatusBanner, EmptyState } from "#shared/ui/StatusBanner.tsx";

import { toSummaryCsv } from "./utils/summaryColumns";

import { Pagination } from "#shared/ui/Pagination.tsx";

import type { SummaryReference } from "./utils/summaryRowTypes";
import { useNavigate } from "react-router-dom";
import { WellDataPresenceTable } from "./components/WellDataPresenceTable";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { fetchGeneralInfo } from "#features/general-info/api.ts";
import { ALL_PROJECTS, useSummaryFilters } from "./hooks/useSummaryFilters";
import { SummaryFilterBar } from "./components/SummaryFilterBar";
import { SummaryOverview } from "./components/SummaryOverview";
import { SummaryTable } from "./components/SummaryTable";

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

  const filters = useSummaryFilters(projects, t);
  const {
    scope,
    depthError,
    inScope,
    effectiveCampaign,
    effectiveTypeFilter,
    overviewCounts,
    targets,
    available,
    setPage,
    pageSize,
    setPageSize,
    safePage,
    pageTargets,
  } = filters;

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

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      <SummaryFilterBar
        filters={filters}
        projects={projects}
        isProjectsLoading={isProjectsLoading}
        isAcrossProjects={isAcrossProjects}
        isBusy={isBusy}
        rowCount={rows.length}
        reload={reload}
        handleExportCsv={handleExportCsv}
      />

      <div className="px-4 py-5 sm:px-6">
        {/* Counts use the same filtered collar list as the table. They do not
            imply that all detail sheets have been loaded or validated. */}
        <SummaryOverview
          appliedHole={appliedHole}
          selectedCount={targets.length}
          inScopeCount={inScope.length}
          isProjectsLoading={isProjectsLoading}
          overviewCounts={overviewCounts}
        />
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
          <SummaryTable rows={rows} applyHole={applyHole} />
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
