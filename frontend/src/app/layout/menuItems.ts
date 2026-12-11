// src/components/layout/menuItems.ts
//
// The sidebar's menu, as data.
//
// Split out of Sidebar.tsx so its shape can be unit tested: the rail
// is a .tsx component and cannot be mounted under `node --test`, but
// the structure behind it - which entries are folders, which slugs
// they point at, which catalogue keys they use - is plain data and
// can be checked.

import type { MessageKey } from "#shared/i18n/messages/en.ts";
import { WELL_TEST_ROUTES } from "../routes.ts";

export type NavItem = {
  /*
   * A catalogue key, not the text. Resolved at render inside the
   * component so the menu re-labels itself when the language changes;
   * this array is module-level and is built once, long before any
   * language has been chosen.
   */
  labelKey: MessageKey;

  /**
   * The icon, drawn on a colored square tile: an emoji, with `tile` the
   * tile's background class. Top-level entries have one; children use a
   * bullet.
   */
  icon?: string;
  tile?: string;

  /**
   * A plain route, used as-is.
   *
   * Absent on a grouping entry like Field Data, which exists only to
   * hold its children - there is no such page, and a link to a route
   * that does not exist would land the user on a blank screen.
   */
  to?: string;

  /**
   * Route prefix for a sheet that is about one drillhole; the applied
   * hole's id is appended. Such an entry is inert until a hole has been
   * applied.
   *
   * General Info uses `to` instead: it is where a hole is applied in
   * the first place, and were it hole-scoped it would grey itself out
   * until a hole was applied, which could then never happen.
   *
   * On a child, either exactly one of `slug` and `to` is set, or
   * `disabled` is (optionally with the planned `to`); menuItems.test.ts
   * pins that.
   */
  slug?: string;

  /**
   * Catalogue key for a small pill on the right, e.g. "nav.soon". A dot
   * when the rail is collapsed.
   */
  badge?: MessageKey;

  /**
   * Visible future feature, deliberately not clickable. It may already
   * carry its planned `to`, which is ignored while disabled: enabling the
   * page is then only registering the route and deleting this flag.
   */
  disabled?: boolean;

  children?: NavItem[];
};

export type NavSection = {
  titleKey: MessageKey;
  items: NavItem[];
};

export const navSections: NavSection[] = [
  {
    titleKey: "nav.sectionMain",
    items: [
      { labelKey: "nav.overview", icon: "📊", tile: "bg-indigo-500", to: "/summary" },
      {
        // Phase 1: group existing report pages; enforcing read-only and
        // well selection belongs to the dedicated Well Passport phase.
        labelKey: "nav.wellPassport",
        icon: "📖", tile: "bg-sky-600",
        children: [
          { labelKey: "nav.wellPassport", to: "/well-passport" },
          { labelKey: "nav.completionReport", to: "/completion-report" },
          { labelKey: "nav.finalReport", to: "/final-report" },
        ],
      },
      {
        labelKey: "nav.instructions",
        icon: "📐", tile: "bg-orange-500",
        children: [
          // General Info is the entry point before a hole has been applied.
          { labelKey: "nav.generalInfo", to: "/general-info" },
          { labelKey: "nav.drilling", slug: "drilling-instruction" },
          { labelKey: "nav.reaming", slug: "reaming-instruction" },
          { labelKey: "nav.tubing", slug: "tubing-instruction" },
          { labelKey: "nav.completion", slug: "completion-instruction" },
        ],
      },
      {
        labelKey: "nav.fieldData",
        icon: "🛠️", tile: "bg-green-600",
        children: [
          { labelKey: "nav.caliper", slug: "caliper" },
          { labelKey: "nav.logCompletion", slug: "log-completion" },
          { labelKey: "nav.wellcadImport", to: "/wellcad-import" },
          { labelKey: "nav.additionalData", disabled: true },
          // Existing functionality retained rather than mistaken for WellCAD Import.
          { labelKey: "nav.inputReport", slug: "input-report" },
          { labelKey: "nav.import", to: "/import" },
        ],
      },
      {
        labelKey: "nav.wellTests",
        icon: "💧", tile: "bg-teal-500",
        children: [
          { labelKey: "nav.airlift", to: WELL_TEST_ROUTES.airLift },
          // Planned pages: no route registered yet (see routes.ts).
          { labelKey: "nav.stepDrawdownTest", to: WELL_TEST_ROUTES.stepDrawdown, disabled: true, badge: "nav.soon" },
          { labelKey: "nav.longTermPumpingTest", to: WELL_TEST_ROUTES.longTermPumping, disabled: true, badge: "nav.soon" },
          { labelKey: "nav.injectionTest", to: WELL_TEST_ROUTES.injection, disabled: true, badge: "nav.soon" },
          { labelKey: "nav.tracerTest", to: WELL_TEST_ROUTES.tracer, disabled: true, badge: "nav.soon" },
        ],
      },
    ],
  },
  {
    titleKey: "nav.sectionData",
    items: [
      { labelKey: "nav.invoice", icon: "🧾", tile: "bg-slate-700", disabled: true },
      { labelKey: "nav.referenceTables", icon: "📋", tile: "bg-slate-500", to: "/reference-tables" },
    ],
  },
];

/** Every top-level entry, in order, across sections. */
export const menuItems: NavItem[] = navSections.flatMap((section) => section.items);

/**
 * The route prefix an entry matches: its own `to`, or `/${slug}` for a
 * hole-scoped sheet (whose real URL carries the hole id after it).
 */
export function routePrefix(item: NavItem): string | undefined {
  return item.to ?? (item.slug ? `/${item.slug}` : undefined);
}

/** Whether `pathname` is this entry's page or a page below it. */
export function matchesPath(item: NavItem, pathname: string): boolean {
  // A placeholder's planned route has no page yet, so it never matches.
  if (item.disabled) return false;
  const prefix = routePrefix(item);
  if (prefix && (pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return true;
  }
  return item.children?.some((child) => matchesPath(child, pathname)) ?? false;
}
