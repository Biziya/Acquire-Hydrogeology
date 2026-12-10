import { LocalizedText } from "../../i18n/LocalizedText";
import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import { useLayoutStore } from "../../store/useLayoutStore";
import { useSelectedHoleStore } from "../../store/useSelectedDrillholeStore";
import { LanguageSelector } from "./LanguageSelector";
import { useTranslation } from "../../i18n/useTranslation.ts";
import { menuItems } from "./menuItems.ts";
import { folderClickAction } from "./folderBehaviour.ts";
import { visibleInstructionSheets } from "../../utils/reamingVisibility.ts";
import type { MessageKey } from "../../i18n/messages/en.ts";

/**
 * One entry of the sidebar.
 *
 * `children` are the hole-scoped instruction sheets. They are nested
 * under General Info rather than listed as four more top-level entries
 * because they are not places you can go on their own: each one reads
 * the drillhole record General Info applies, and opening one without a
 * hole lands on an empty "No drillhole selected" page.
 */
export function Sidebar() {
  const { t } = useTranslation();

  /*
   * Which folders are open, by label key.
   *
   * Starts empty: every folder is closed on load, deliberately, and
   * the choice is not remembered between sessions. Opening one is a
   * decision about the next few minutes, not a setting.
   */
  const [openFolders, setOpenFolders] = useState<Set<MessageKey>>(
    () => new Set(),
  );

  function toggleFolder(labelKey: MessageKey) {
    setOpenFolders((current) => {
      const next = new Set(current);

      if (next.has(labelKey)) next.delete(labelKey);
      else next.add(labelKey);

      return next;
    });
  }

  const sidebarCollapsed = useLayoutStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useLayoutStore((state) => state.toggleSidebar);
  const setSidebarCollapsed = useLayoutStore(
    (state) => state.setSidebarCollapsed,
  );

  /*
   * The applied hole, which is what makes the four instruction links
   * reachable. Without one they are shown but inert, with the reason in
   * the tooltip - that reads better than hiding four entries and
   * leaving the user to guess why the menu changed shape.
   */
  const hole = useSelectedHoleStore((state) => state.hole);
  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);
  const project = useSelectedHoleStore((state) => state.project);
  const holeId = hole?.holeId ?? null;

  const { pathname } = useLocation();

  return (
    <aside
      className={`
        fixed left-0 top-0 z-20 h-screen overflow-y-auto
        bg-slate-950 text-white
        transition-all duration-300 ease-in-out
        ${sidebarCollapsed ? "w-[72px]" : "w-[260px]"}
      `}
    >
      <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-800 bg-slate-950 px-4">
        {!sidebarCollapsed && (
          <span className="whitespace-nowrap text-lg font-bold"><LocalizedText messageKey="ui.drillApp" /></span>
        )}

        <button
          onClick={toggleSidebar}
          className="
            flex h-8 w-8 items-center justify-center rounded-lg
            bg-slate-800 text-white
            hover:bg-slate-700
          "
        >
          {sidebarCollapsed ? "→" : "←"}
        </button>
      </div>

      {/*
        Which borehole is being edited, directly under the app name and
        above the menu.

        It belongs here rather than on each page: every sheet below is
        about this one hole, and the rail is the only thing on screen
        on all of them. Without it the answer to "which hole am I
        looking at?" was on General Info and nowhere else, which is a
        poor place for it once you have navigated away.

        Hidden when the rail is collapsed - a 72px column cannot show
        an id like IZO_450_056_39_B, and a truncated one is worse than
        none.
      */}
      {!sidebarCollapsed && (
        <div className="border-b border-slate-800 px-4 py-3">
          {holeId ? (
            <>
              <div className="text-[10px] uppercase tracking-wide text-slate-500">
                {t("hole.applied")}
              </div>

              {/*
                break-all, not truncate: these ids are long and every
                segment carries meaning, so a cut-off one could be
                read as a different hole. Better two lines than a
                wrong id.
              */}
              <div
                title={holeId}
                className="break-all text-[13px] font-semibold leading-tight text-white"
              >
                {holeId}
              </div>

              {project && (
                <div className="mt-0.5 break-all text-[11px] text-slate-400">
                  {project.projectId}
                </div>
              )}
            </>
          ) : (
            <div className="text-[11px] leading-tight text-slate-500">
              {t("hole.none")}
              <br />
              {t("hole.chooseOnGeneralInfo")}
            </div>
          )}
        </div>
      )}

      <nav className="space-y-2 p-3">
        {menuItems.map((item) => {
          /*
           * The sheets are children of General Info, so the parent stays
           * lit while one of them is open. NavLink's own isActive only
           * matches its own path and would go dark the moment you opened
           * the Tubing sheet, making the group look unselected.
           */
          /*
           * An unreamed hole has no reaming sheet, so the rail does
           * not offer one. Until a hole is applied there is no flag
           * to read and the entry stays hidden - the menu is shorter
           * until the hole says it is reamed.
           *
           * Filtered here rather than in menuItems.ts because it
           * depends on the applied hole, which that module knows
           * nothing about. The same helper drives the buttons on
           * General Info, so the two cannot disagree.
           */
          const children = item.children
            ? visibleInstructionSheets(item.children, generalInfo?.isReaming)
            : undefined;

          const isChildActive =
            children?.some((child) =>
              pathname.startsWith(child.path ?? `/${child.slug}`),
            ) ?? false;

          const isOpen = openFolders.has(item.labelKey);

          /*
           * Shared by the link and the folder header so the two sit
           * at the same height and their icons line up; only the
           * element around them differs.
           */
          const rowClass = (lit: boolean) => `
            group flex h-11 w-full items-center gap-3 rounded-xl px-3
            text-sm font-medium
            transition-all duration-200
            ${lit ? "bg-slate-800 text-white" : "text-slate-300"}
            ${item.itemClass}
          `;

          const contents = (
            <>
              <span
                className={`
                  flex h-8 w-8 min-w-8 items-center justify-center rounded-lg
                  transition-all duration-200
                  ${item.iconClass}
                `}
              >
                {item.icon}
              </span>

              {!sidebarCollapsed && (
                <span className="whitespace-nowrap">{t(item.labelKey)}</span>
              )}
            </>
          );

          return (
            <div key={item.labelKey}>
              {item.disabled ? (
                <span
                  aria-disabled="true"
                  title={t("nav.comingSoon")}
                  className="flex h-11 w-full cursor-not-allowed items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-500"
                >
                  {contents}
                </span>
              ) : item.path === undefined ? (
                /*
                 * A grouping entry with no page of its own. A button,
                 * because it does something: it opens and closes the
                 * group. aria-expanded tells a screen reader which
                 * way it currently is.
                 *
                 * Clicking it while the rail is collapsed opens the
                 * rail as well. Collapsed to 72px there is no room
                 * for children, so without this every page inside a
                 * folder - General Info included - would be
                 * unreachable from a collapsed rail.
                 *
                 * It lights up when one of its children is open, so
                 * the group reads as the current section even while
                 * closed.
                 */
                <button
                  type="button"
                  aria-expanded={isOpen}
                  title={sidebarCollapsed ? t(item.labelKey) : ""}
                  onClick={() => {
                    const action = folderClickAction({
                      sidebarCollapsed,
                      isOpen,
                    });

                    if (action.expandRail) setSidebarCollapsed(false);
                    if (action.toggleFolder) toggleFolder(item.labelKey);
                  }}
                  className={`${rowClass(isChildActive)} hover:text-white`}
                >
                  {contents}

                  {!sidebarCollapsed && (
                    <span
                      aria-hidden="true"
                      className={`ml-auto text-[10px] transition-transform duration-200 ${
                        isOpen ? "rotate-90" : ""
                      }`}
                    >
                      ▶
                    </span>
                  )}
                </button>
              ) : (
                <NavLink
                  to={item.path}
                  title={sidebarCollapsed ? t(item.labelKey) : ""}
                  className={({ isActive }) =>
                    `${rowClass(isActive || isChildActive)} hover:text-white`
                  }
                >
                  {contents}
                </NavLink>
              )}

              {/*
                Collapsed to icons there is no room for a second level,
                and a 72px rail of unlabelled sub-items says nothing.

                Otherwise shown only while the group is open. Every
                group starts closed on load.
              */}
              {children && children.length > 0 && !sidebarCollapsed && isOpen && (
                <ul className="mt-1 space-y-0.5 border-l border-slate-800 pl-3 ml-5">
                  {children.map((child) =>
                    /*
                     * A child with its own `path` is not about an
                     * applied hole - General Info, where a hole is
                     * applied in the first place - so it is always
                     * reachable. The rest take the applied hole's id
                     * and are inert without one.
                     */
                    child.disabled ? (
                      <li key={child.labelKey}>
                        <span
                          aria-disabled="true"
                          title={t("nav.comingSoon")}
                          className="flex h-8 cursor-not-allowed items-center rounded-lg px-3 text-[13px] text-slate-600"
                        >
                          {t(child.labelKey)}
                        </span>
                      </li>
                    ) : child.path !== undefined || holeId ? (
                      <li key={child.labelKey}>
                        <NavLink
                          to={child.path ?? `/${child.slug}/${holeId}`}
                          className={({ isActive }) => `
                            flex h-8 items-center rounded-lg px-3 text-[13px]
                            transition-colors duration-150
                            ${
                              isActive
                                ? "bg-slate-800 font-semibold text-white"
                                : "text-slate-400 hover:bg-slate-900 hover:text-white"
                            }
                          `}
                        >
                          {t(child.labelKey)}
                        </NavLink>
                      </li>
                    ) : (
                      <li key={child.labelKey}>
                        <span
                          title={t("nav.applyHoleFirst")}
                          aria-disabled="true"
                          className="
                            flex h-8 cursor-not-allowed items-center rounded-lg
                            px-3 text-[13px] text-slate-600
                          "
                        >
                          {t(child.labelKey)}
                        </span>
                      </li>
                    ),
                  )}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/*
        At the foot of the rail rather than in a page header: the
        language is a property of the whole app, and every screen -
        including the printed sheets - follows it.

        Hidden when the rail is collapsed to icons; a bare <select> in
        a 72px column has nowhere to show "Français".

        It sits directly under the last nav item and scrolls with
        them, rather than being pinned to the bottom of the rail: the
        <aside> is a plain block with overflow-y-auto, so pinning it
        would mean making the aside a flex column and giving the nav
        flex-1, which moves the existing menu's layout. Worth doing if
        you want it anchored, but not as a side effect of this.
      */}
      {!sidebarCollapsed && (
        <div className="border-t border-slate-800 px-3 py-3">
          <LanguageSelector />
        </div>
      )}
    </aside>
  );
}
