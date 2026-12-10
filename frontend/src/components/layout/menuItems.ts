// src/components/layout/menuItems.ts
//
// The sidebar's menu, as data.
//
// Split out of Sidebar.tsx so its shape can be unit tested: the rail
// is a .tsx component and cannot be mounted under `node --test`, but
// the structure behind it - which entries are folders, which slugs
// they point at, which catalogue keys they use - is plain data and
// can be checked.

import type { MessageKey } from "../../i18n/messages/en.ts";

export type MenuChild = {
  /*
   * A catalogue key, not the text. Resolved at render inside the
   * component so the menu re-labels itself when the language changes;
   * this array is module-level and is built once, long before any
   * language has been chosen.
   */
  labelKey: MessageKey;

  /**
   * Route prefix; the applied hole's id is appended.
   *
   * Set on a sheet that is about one drillhole, which is most of
   * them. Such an entry is inert until a hole has been applied.
   */
  slug?: string;

  /**
   * A plain route, used as-is, for a child that is not about one
   * drillhole.
   *
   * General Info is the only one: it is where a hole is applied in
   * the first place. Were it hole-scoped it would grey itself out
   * until a hole was applied, which could then never happen.
   *
   * Exactly one of `slug` and `path` is set; menuItems.test.ts pins
   * that.
   */
  path?: string;
  /** A planned page with no route yet. */
  disabled?: boolean;
};

export type MenuItem = {
  labelKey: MessageKey;

  /**
   * The page this entry opens, where it has one.
   *
   * Absent on a grouping entry like Manual Input, which exists only
   * to hold its children - there is no such page, and a NavLink to a
   * route that does not exist would land the user on a blank screen.
   */
  path?: string;
  /** Visible future feature, deliberately not clickable. */
  disabled?: boolean;
  icon: string;
  itemClass: string;
  iconClass: string;
  children?: MenuChild[];
};

export const menuItems: MenuItem[] = [
  {
    labelKey: "nav.overview",
    path: "/summary",
    icon: "📊",
    itemClass: "hover:bg-indigo-500",
    iconClass: "bg-indigo-500 group-hover:bg-indigo-500 group-hover:text-white",
  },
  {
    // Phase 1: group existing report pages; enforcing read-only and
    // well selection belongs to the dedicated Well Passport phase.
    labelKey: "nav.wellPassport",
    icon: "📖",
    itemClass: "hover:bg-sky-600",
    iconClass: "bg-sky-600 group-hover:bg-sky-600 group-hover:text-white",
    children: [
      { labelKey: "nav.wellPassport", path: "/well-passport" },
      { labelKey: "nav.completionReport", path: "/completion-report" },
      { labelKey: "nav.finalReport", path: "/final-report" },
    ],
  },
  {
    labelKey: "nav.instructions",
    icon: "📐",
    itemClass: "hover:bg-orange-500",
    iconClass: "bg-orange-500 group-hover:bg-orange-500 group-hover:text-white",
    children: [
      // General Info is the entry point before a hole has been applied.
      { labelKey: "nav.generalInfo", path: "/general-info" },
      { labelKey: "nav.drilling", slug: "drilling-instruction" },
      { labelKey: "nav.reaming", slug: "reaming-instruction" },
      { labelKey: "nav.tubing", slug: "tubing-instruction" },
      { labelKey: "nav.completion", slug: "completion-instruction" },
    ],
  },
  {
    labelKey: "nav.fieldData",
    icon: "🛠️",
    itemClass: "hover:bg-green-600",
    iconClass: "bg-green-600 group-hover:bg-green-600 group-hover:text-white",
    children: [
      { labelKey: "nav.caliper", slug: "caliper" },
      { labelKey: "nav.logCompletion", slug: "log-completion" },
      { labelKey: "nav.airlift", path: "/airlift" },
      { labelKey: "nav.wellcadImport", path: "/wellcad-import" },
      { labelKey: "nav.additionalData", disabled: true },
      // Existing functionality retained rather than mistaken for WellCAD Import.
      { labelKey: "nav.inputReport", slug: "input-report" },
      { labelKey: "nav.import", path: "/import" },
    ],
  },
  {
    labelKey: "nav.invoice",
    disabled: true,
    icon: "🧾",
    itemClass: "",
    iconClass: "bg-slate-700",
  },
  {
    labelKey: "nav.referenceTables",
    path: "/reference-tables",
    icon: "📋",
    itemClass: "hover:bg-slate-500",
    iconClass: "bg-slate-500 group-hover:bg-slate-500 group-hover:text-white",
  },
];
