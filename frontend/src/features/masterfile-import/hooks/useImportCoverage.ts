import { useMemo, useState } from "react";

import type { useReference } from "#shared/hooks/useReference.ts";
import { useSummary } from "#features/summary/hooks/useSummary.ts";

import {
  buildHoleOptions,
  campaignNames,
  filterHoleOptions,
  holeTypeNames,
  usableFilter,
} from "#shared/utils/holeOptions.ts";

import {
  clampPage,
  DEFAULT_PAGE_SIZE,
  pageOf,
} from "#shared/utils/pagination.ts";

import type { SummaryReference } from "#features/summary/utils/summaryRowTypes.ts";
import type { Drillhole, Project } from "#shared/types/common.types.ts";

/**
 * The hole type the list opens on.
 *
 * Falls back to every type when a project has none of these, so the
 * table is never mysteriously empty.
 */
const DEFAULT_HOLE_TYPE = "Technology";

/**
 * The coverage list's filters, the page of holes being read, and what
 * the Summary loader reports for each of them.
 */
export function useImportCoverage(reference: ReturnType<typeof useReference>) {
  const {
    projects,
    subcontractors,
    suppliers,
    rigs,
    screenMaterials,
    gravelSizes,
    clayPlugTypes,
    diameters,
    completionPhases,
  } = reference;

  const [projectFilter, setProjectFilter] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("");

  /*
   * Technology holes by default rather than everything.
   *
   * Reading six sheets for every hole of every project is a lot of
   * requests to fire before the user has said what they are looking
   * for, and these are the holes this page is mostly used for. "All
   * types" is one click away.
   */
  const [typeFilter, setTypeFilter] = useState(DEFAULT_HOLE_TYPE);
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);

  const allOptions = useMemo(() => buildHoleOptions(projects), [projects]);

  /*
   * The three filters cascade: the project decides which campaigns
   * exist, and the campaign decides which hole types do. Each list is
   * built from what the ones above it leave, so no combination can be
   * chosen that matches nothing.
   */
  const withinProject = useMemo(
    () => filterHoleOptions(allOptions, { projectId: projectFilter }),
    [allOptions, projectFilter],
  );

  const campaignChoices = useMemo(
    () => campaignNames(withinProject),
    [withinProject],
  );

  const effectiveCampaign = usableFilter(campaignFilter, campaignChoices);

  const typeChoices = useMemo(
    () =>
      holeTypeNames(
        filterHoleOptions(withinProject, { campaign: effectiveCampaign }),
      ),
    [withinProject, effectiveCampaign],
  );

  /*
   * A default that matches nothing would read as a broken page, so it
   * gives way to "all types" when the chosen project has no holes of
   * that type.
   */
  const effectiveTypeFilter = usableFilter(typeFilter, typeChoices);

  const scopedHoles = useMemo(
    () =>
      filterHoleOptions(allOptions, {
        projectId: projectFilter,
        campaign: effectiveCampaign,
        holeTypeName: effectiveTypeFilter,
      }),
    [allOptions, projectFilter, effectiveCampaign, effectiveTypeFilter],
  );

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  /*
   * Only the page being looked at is read. Each hole costs six
   * requests, so a campaign of ten thousand holes was sixty thousand
   * requests before a single row appeared.
   */
  const safePage = clampPage(page, scopedHoles.length, pageSize);

  const pageHoles = useMemo(
    () => pageOf(scopedHoles, safePage, pageSize),
    [scopedHoles, safePage, pageSize],
  );

  /*
   * A changed filter starts again at the first page. Reset while
   * rendering rather than in an effect, so the old page number is never
   * fetched for the new filters.
   */
  const filterKey = JSON.stringify([projectFilter, effectiveCampaign, effectiveTypeFilter, onlyIncomplete]);
  const [appliedFilterKey, setAppliedFilterKey] = useState(filterKey);

  if (filterKey !== appliedFilterKey) {
    setAppliedFilterKey(filterKey);
    setPage(1);
  }

  const summaryReference: SummaryReference = useMemo(
    () => ({
      rigs,
      subcontractors,
      suppliers,
      screenMaterials,
      gravelSizes,
      clayPlugTypes,
      completionPhases,
      diameters,
      tubingSizes: reference.tubingSizes,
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
      reference.tubingSizes,
    ],
  );

  /*
   * Coverage reuses the Summary's loader: it already reads the six
   * sheets per hole, five at a time, and caches what it has read. A
   * second loader doing the same job would only be a second place for
   * the concurrency and caching to go wrong.
   */
  const { rows, isLoading, progress } = useSummary(
    pageHoles,
    summaryReference,
  );

  const coverageRows = useMemo(() => {
    const visible = onlyIncomplete
      ? rows.filter((row) => Object.values(row.present).some((has) => !has))
      : rows;

    return visible;
  }, [rows, onlyIncomplete]);

  const holeByWellId = useMemo(() => {
    const map = new Map<string, { project: Project; hole: Drillhole }>();

    for (const option of allOptions) {
      map.set(option.hole.holeId, option);
    }

    return map;
  }, [allOptions]);

  return {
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
  };
}

export type ImportCoverage = ReturnType<typeof useImportCoverage>;
