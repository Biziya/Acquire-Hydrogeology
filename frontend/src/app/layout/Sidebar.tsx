import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import { useLayoutStore } from "./useLayoutStore";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { matchesPath, navSections, type NavItem } from "./menuItems.ts";
import { DESKTOP_QUERY, useMediaQuery } from "./useMediaQuery.ts";
import { SidebarFooter } from "./sidebar/SidebarFooter.tsx";
import { SidebarHeader } from "./sidebar/SidebarHeader.tsx";
import { SidebarSection } from "./sidebar/SidebarSection.tsx";
import { SidebarItem } from "./sidebar/SidebarItem.tsx";
import type { SidebarContext } from "./sidebar/sidebarResolve.ts";

/**
 * The parents that lead to the current page, outermost first - the
 * groups to open so the page's own entry is visible.
 */
function openChainFor(items: NavItem[], pathname: string): string[] {
  for (const item of items) {
    if (item.children && matchesPath(item, pathname)) {
      return [item.labelKey, ...openChainFor(item.children, pathname)];
    }
  }
  return [];
}

const allItems = navSections.flatMap((section) => section.items);

/**
 * The app's navigation rail.
 *
 * Desktop (>= 992px): fixed beside the page, 260px, or 72px icons-only
 * when collapsed. Below that: an off-canvas drawer opened from the top
 * bar in AppLayout, always full width.
 */
export function Sidebar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const sidebarCollapsed = useLayoutStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useLayoutStore((state) => state.toggleSidebar);
  const mobileOpen = useLayoutStore((state) => state.mobileOpen);
  const setMobileOpen = useLayoutStore((state) => state.setMobileOpen);

  // Collapsing is a desktop thing; the drawer always shows labels.
  const collapsed = isDesktop && sidebarCollapsed;

  const hole = useSelectedHoleStore((state) => state.hole);
  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);
  const holeId = hole?.holeId ?? null;

  /*
   * Which groups are open: one per depth, so opening a group closes its
   * siblings. Starts on the group holding the current page, and follows
   * navigation the same way, so a refresh on Caliper shows Field Data
   * open with Caliper lit.
   */
  const [openKeys, setOpenKeys] = useState<string[]>(() => openChainFor(allItems, pathname));
  const [chainPath, setChainPath] = useState(pathname);

  if (chainPath !== pathname) {
    setChainPath(pathname);
    const chain = openChainFor(allItems, pathname);
    if (chain.length > 0) setOpenKeys(chain);
  }

  function onToggle(depth: number, key: string) {
    setOpenKeys((current) =>
      current[depth] === key ? current.slice(0, depth) : [...current.slice(0, depth), key],
    );
  }

  // The drawer closes once a page has been chosen.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  // ...and on Escape while it is open.
  useEffect(() => {
    if (!mobileOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, setMobileOpen]);

  const ctx: SidebarContext = {
    collapsed,
    pathname,
    holeId,
    isReaming: generalInfo?.isReaming,
    openKeys,
    onToggle,
  };

  return (
    <>
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-[39] bg-black/40 min-[992px]:hidden"
        />
      )}

      <aside
        id="app-sidebar"
        data-nav
        className={`
          fixed left-0 top-0 z-40 flex h-screen flex-col
          border-r border-slate-800 bg-slate-950 leading-[1.4] text-nav-text
          transition-[width,translate] duration-200 ease-out
          min-[992px]:translate-none
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
          ${collapsed ? "w-[72px]" : "w-[260px]"}
        `}
      >
        <SidebarHeader
          collapsed={collapsed}
          drawer={!isDesktop}
          onClick={isDesktop ? toggleSidebar : () => setMobileOpen(false)}
        />

        <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-4 [scrollbar-width:thin]">
          {navSections.map((section, index) => (
            <SidebarSection
              key={section.titleKey}
              title={t(section.titleKey)}
              first={index === 0}
              collapsed={collapsed}
            >
              {section.items.map((item) => (
                <li key={item.labelKey}>
                  <SidebarItem item={item} depth={0} ctx={ctx} />
                </li>
              ))}
            </SidebarSection>
          ))}
        </nav>

        <SidebarFooter collapsed={collapsed} />
      </aside>
    </>
  );
}
