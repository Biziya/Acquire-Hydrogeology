import { useMemo, useState } from "react";

import { useDebouncedValue } from "#shared/hooks/useDebouncedValue.ts";

import type { I18nContextValue } from "#shared/i18n/context.ts";
import type { Project } from "#shared/types/common.types.ts";
import type { SummaryTarget } from "./useSummary";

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

import { overviewProgressCounts } from "../utils/overviewMetrics.ts";
import { filterByDepthBounds, parseDepthBounds } from "../utils/summaryDepthFilter.ts";
import {
  ANY_PROGRESS,
  filterByHoleId,
  filterByProgress,
} from "../utils/holeProgress.ts";

/** The value the project box uses for "every project". */
export const ALL_PROJECTS = "\u0000all";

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

/** How long the typed filters must stay unchanged before they apply. */
const TYPING_SETTLE_MS = 250;

/**
 * The Summary page's filters, the wells they leave, the hand-picked
 * selection within those and the page of it being read.
 */
export function useSummaryFilters(
  projects: Project[],
  t: I18nContextValue["t"],
) {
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

  /*
   * The typed boxes show (and validate) every keystroke, but the hole
   * list - and with it the fetch - follows them only once typing pauses.
   */
  const settledWellIdSearch = useDebouncedValue(wellIdSearch, TYPING_SETTLE_MS);
  const settledMinFinalDepth = useDebouncedValue(minFinalDepth, TYPING_SETTLE_MS);
  const settledMaxFinalDepth = useDebouncedValue(maxFinalDepth, TYPING_SETTLE_MS);
  const settledDepthBounds = useMemo(
    () => parseDepthBounds(settledMinFinalDepth, settledMaxFinalDepth),
    [settledMinFinalDepth, settledMaxFinalDepth],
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
          settledWellIdSearch,
        ),
        settledDepthBounds,
      ).sort(
        (first, second) =>
          first.project.projectId.localeCompare(second.project.projectId) ||
          first.hole.holeId.localeCompare(second.hole.holeId),
      ),
    [withinCampaign, effectiveTypeFilter, progressFilter, settledWellIdSearch, settledDepthBounds],
  );

  /*
   * Null means "everything in scope", which is different from an empty
   * set. Without the distinction a fresh scope would start with no
   * wells chosen and the page would look broken until you opened the
   * picker.
   */
  const overviewCounts = useMemo(() => overviewProgressCounts(available), [available]);

  const [chosenIds, setChosenIds] = useState<Set<string> | null>(null);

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
   * Changing any filter starts again with everything it leaves.
   * Reset while rendering rather than in an effect, so the old page and
   * selection are never committed and never fetched for the new filters.
   */
  const filterKey = JSON.stringify([scope, effectiveCampaign, effectiveTypeFilter, progressFilter, settledWellIdSearch, settledMinFinalDepth, settledMaxFinalDepth]);
  const [appliedFilterKey, setAppliedFilterKey] = useState(filterKey);

  if (filterKey !== appliedFilterKey) {
    setAppliedFilterKey(filterKey);
    setChosenIds(null);
    setPage(1);
  }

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

  return {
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
    depthError,
    inScope,
    campaignChoices,
    effectiveCampaign,
    typeChoices,
    effectiveTypeFilter,
    available,
    overviewCounts,
    selectedIds,
    setChosenIds,
    targets,
    setPage,
    pageSize,
    setPageSize,
    safePage,
    pageTargets,
  };
}

export type SummaryFilters = ReturnType<typeof useSummaryFilters>;
