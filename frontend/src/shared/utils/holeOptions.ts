// src/utils/holeOptions.ts
//
// The drillhole selector's list, and the two filters that narrow it.
//
// Kept free of imports beyond types so it can be unit tested directly.

import type { Drillhole, Project } from "#shared/types/common.types.ts";

export type HoleOption = {
  /** project::hole, which is what the page stores and compares on. */
  key: string;
  project: Project;
  hole: Drillhole;
};

/** "Any project", "any campaign" and "any type", as the selects use them. */
export const ANY_PROJECT = "";
export const ANY_CAMPAIGN = "";
export const ANY_HOLE_TYPE = "";

/**
 * Every hole across every project, de-duplicated and sorted.
 *
 * Sorted by hole then project, and compared with `numeric` so
 * TEST_HOLE_2 sorts before TEST_HOLE_10 rather than after it. A hole
 * that belongs to two projects appears once per project but never
 * twice for the same pair (TC-GEN-102).
 */
export function buildHoleOptions(projects: Project[]): HoleOption[] {
  const seen = new Set<string>();

  return projects
    .flatMap((project) =>
      (project.drillHoles ?? []).map((hole) => ({
        key: `${project.projectId}::${hole.holeId}`,
        project,
        hole,
      })),
    )
    .filter((option) => {
      if (seen.has(option.key)) return false;
      seen.add(option.key);
      return true;
    })
    .sort((first, second) => {
      const byHole = first.hole.holeId.localeCompare(
        second.hole.holeId,
        undefined,
        { numeric: true, sensitivity: "base" },
      );

      if (byHole !== 0) return byHole;

      return first.project.projectId.localeCompare(
        second.project.projectId,
        undefined,
        { numeric: true, sensitivity: "base" },
      );
    });
}

/**
 * A hole's campaign, or null where the view has none recorded.
 *
 * This is acQuire's `Prospect` column. Like the purpose it is free
 * text, so it is matched as a string; blank and whitespace-only values
 * read as "not recorded" rather than becoming a campaign of their own.
 */
export function campaignNameOf(option: HoleOption): string | null {
  const value = option.hole.prospect?.trim();

  return value ? value : null;
}

/**
 * The campaigns actually present, for the campaign filter.
 *
 * Derived from the holes handed in rather than from every hole, so a
 * caller that has already narrowed to one project gets only that
 * project's campaigns and can never pick a combination that matches
 * nothing.
 */
export function campaignNames(options: HoleOption[]): string[] {
  const names = new Set<string>();

  for (const option of options) {
    const name = campaignNameOf(option);
    if (name) names.add(name);
  }

  return [...names].sort((first, second) =>
    first.localeCompare(second, undefined, {
      numeric: true,
      sensitivity: "base",
    }),
  );
}

/**
 * A hole's type, or null where the view has none recorded.
 *
 * `holePurpose` is acQuire's own column and is free text, so a type
 * filter matches on the string rather than on a reference id. Blank
 * and whitespace-only values read as "not recorded" so they do not
 * become a filter option of their own.
 */
export function holeTypeNameOf(option: HoleOption): string | null {
  const value = option.hole.holePurpose?.trim();

  return value ? value : null;
}

/**
 * The hole types actually present, for the type filter.
 *
 * Derived from the holes rather than from the reference list, so the
 * filter never offers a type that would narrow the list to nothing.
 */
export function holeTypeNames(options: HoleOption[]): string[] {
  const names = new Set<string>();

  for (const option of options) {
    const name = holeTypeNameOf(option);
    if (name) names.add(name);
  }

  return [...names].sort((first, second) =>
    first.localeCompare(second, undefined, { sensitivity: "base" }),
  );
}

/** The projects actually carrying holes, for the project filter. */
export function projectsWithHoles(options: HoleOption[]): Project[] {
  const byId = new Map<string, Project>();

  for (const option of options) {
    if (!byId.has(option.project.projectId)) {
      byId.set(option.project.projectId, option.project);
    }
  }

  return [...byId.values()].sort((first, second) =>
    first.projectId.localeCompare(second.projectId, undefined, {
      numeric: true,
      sensitivity: "base",
    }),
  );
}

/** Narrows the list by project and by hole type. Blank means "any". */
export function filterHoleOptions(
  options: HoleOption[],
  {
    projectId = ANY_PROJECT,
    campaign = ANY_CAMPAIGN,
    holeTypeName = ANY_HOLE_TYPE,
  }: { projectId?: string; campaign?: string; holeTypeName?: string },
): HoleOption[] {
  return options.filter((option) => {
    if (projectId && option.project.projectId !== projectId) return false;

    if (campaign && campaignNameOf(option) !== campaign) return false;

    if (holeTypeName && holeTypeNameOf(option) !== holeTypeName) return false;

    return true;
  });
}

/**
 * Holds a free-text filter to a value that still exists.
 *
 * The three filters cascade - project narrows the campaigns, campaign
 * narrows the types - so a choice made before the one above it changed
 * can be left matching nothing. Rather than show an empty table, the
 * filter gives way to "any".
 */
export function usableFilter(
  chosen: string,
  available: readonly string[],
): string {
  return chosen && available.includes(chosen) ? chosen : "";
}

/**
 * Whether a hole id occurs under more than one project in this list.
 *
 * The dropdown shows the hole id alone, now that the project is its own
 * filter. That is unambiguous until two projects use the same hole id
 * and no project filter is set, which would put two identical rows in
 * front of the user. Those rows - and only those - keep the project
 * beside them.
 */
export function ambiguousHoleIds(options: HoleOption[]): Set<string> {
  const counts = new Map<string, number>();

  for (const option of options) {
    counts.set(option.hole.holeId, (counts.get(option.hole.holeId) ?? 0) + 1);
  }

  return new Set(
    [...counts.entries()]
      .filter(([, count]) => count > 1)
      .map(([holeId]) => holeId),
  );
}

/** The text searched when the user types into the combobox. */
export function searchTextOf(option: HoleOption): string {
  /*
   * The project stays searchable even though it is no longer shown:
   * typing a project code is a quick way to narrow the list without
   * reaching for the filter, and nothing is lost by allowing it.
   */
  return `${option.hole.holeId} ${option.project.projectId} ${
    holeTypeNameOf(option) ?? ""
  } ${option.hole.subPurpose ?? ""} ${campaignNameOf(option) ?? ""}`.toLowerCase();
}

/**
 * How many holes the filters leave, in words.
 *
 * Shown under the controls rather than inside the Holes column: the
 * controls row is bottom-aligned, so a message inside it changed that
 * column's height and slid the filters and the Apply button out of
 * line with the input.
 */
export function holeFilterSummary(count: number): string {
  if (count === 0) return "No holes match these filters.";

  if (count === 1) return "1 hole matches these filters.";

  return `${count} holes match these filters.`;
}
