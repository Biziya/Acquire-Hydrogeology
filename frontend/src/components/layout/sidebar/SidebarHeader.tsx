import { ChevronsLeft, ChevronsRight, X } from "lucide-react";

import { useTranslation } from "../../../i18n/useTranslation.ts";

/**
 * The top of the rail, as ONE button: app name and arrow together.
 *
 * It replaces a title with a small separate "←" next to it, which was a
 * 32px target in a corner. The whole 70px row is now the target. On the
 * collapsed rail only the "»" shows, centred: the row is the toggle, so
 * the arrow is the clearest thing it can say.
 *
 * In the mobile drawer collapsing makes no sense (the drawer is always
 * full width), so the same row closes the drawer instead.
 */
export function SidebarHeader({
  collapsed,
  drawer,
  onClick,
}: {
  collapsed: boolean;
  /** Rendered as the mobile drawer rather than the desktop rail. */
  drawer: boolean;
  onClick: () => void;
}) {
  const { t } = useTranslation();

  const label = drawer
    ? t("nav.closeMenu")
    : collapsed
      ? t("nav.expandSidebar")
      : t("nav.collapseSidebar");

  const Arrow = drawer ? X : collapsed ? ChevronsRight : ChevronsLeft;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`
        group flex h-[70px] w-full shrink-0 items-center border-b border-slate-800
        transition-colors duration-200 hover:bg-slate-900
        ${collapsed ? "justify-center px-0" : "gap-3 px-[22px]"}
      `}
    >
      {!collapsed && (
        <span className="truncate text-nav-title font-bold text-nav-strong">
          {t("ui.drillApp")}
        </span>
      )}

      <Arrow
        aria-hidden="true"
        size={22}
        strokeWidth={1.5}
        className={`shrink-0 text-nav-muted transition-colors group-hover:text-nav-strong ${
          collapsed ? "" : "ml-auto"
        }`}
      />
    </button>
  );
}
