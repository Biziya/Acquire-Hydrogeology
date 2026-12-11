// What a sidebar entry resolves to, once the applied hole is known.

import { visibleInstructionSheets } from "#shared/utils/reamingVisibility.ts";
import { matchesPath, type NavItem } from "../menuItems.ts";

/** What every entry needs to know about the rail and the app around it. */
export type SidebarContext = {
  /** Desktop rail shrunk to icons. Never true in the mobile drawer. */
  collapsed: boolean;
  pathname: string;
  /**
   * The applied hole. Hole-scoped sheets need its id in their URL, so
   * without one they are shown but inert, with the reason as a tooltip -
   * that reads better than hiding entries and leaving the user to guess
   * why the menu changed shape.
   */
  holeId: string | null;
  /** An unreamed hole has no reaming sheet, so the menu does not offer one. */
  isReaming: boolean | null | undefined;
  /** The open parent at each depth; one per level, so siblings close. */
  openKeys: string[];
  onToggle: (depth: number, key: string) => void;
};

/** What one entry resolves to, once the applied hole is known. */
export function resolve(item: NavItem, ctx: SidebarContext, t: (key: NavItem["labelKey"]) => string) {
  const children = item.children
    ? visibleInstructionSheets(item.children, ctx.isReaming)
    : undefined;

  return {
    label: t(item.labelKey),
    children: children && children.length > 0 ? children : undefined,
    /*
     * A parent stays lit while one of its pages is open, so the group
     * reads as the current section even while it is closed.
     */
    active: matchesPath(item, ctx.pathname),
    blockedReason: item.disabled
      ? t("nav.comingSoon")
      : item.slug && !ctx.holeId
        ? t("nav.applyHoleFirst")
        : undefined,
    href: item.disabled ? undefined : item.to ??(item.slug && ctx.holeId ? `/${item.slug}/${ctx.holeId}` : undefined),
  };
}
