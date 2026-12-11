import { useId } from "react";
import { NavLink } from "react-router-dom";
import { ChevronRight } from "lucide-react";

import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { NavItem } from "../menuItems.ts";
import { Hint } from "./Hint.tsx";
import { RailItem } from "./RailItem.tsx";
import { NavIcon } from "./NavIcon.tsx";
import { resolve, type SidebarContext } from "./sidebarResolve.ts";
import { navBadge, navDisabled } from "./styles.ts";

/**
 * One entry, and - recursively - the entries under it.
 *
 * Parents are buttons (they open and close a group, they go nowhere);
 * pages are links. Depth 0 rows carry a colored icon tile, deeper rows a
 * hollow bullet.
 */
export function SidebarItem({
  item,
  depth,
  ctx,
}: {
  item: NavItem;
  depth: number;
  ctx: SidebarContext;
}) {
  const { t } = useTranslation();
  const id = useId();
  const { label, children, active, blockedReason, href } = resolve(item, ctx, t);

  if (ctx.collapsed && depth === 0) {
    return (
      <RailItem
        item={item}
        label={label}
        childItems={children}
        active={active}
        blockedReason={blockedReason}
        href={href}
        renderChild={(child) => (
          <SidebarItem item={child} depth={1} ctx={{ ...ctx, collapsed: false }} />
        )}
      />
    );
  }

  const top = depth === 0;
  const open = ctx.openKeys[depth] === item.labelKey;

  const tone = blockedReason
    ? navDisabled
    : active
      ? `font-bold text-nav-strong ${top && !children ? "bg-nav-active" : ""}`
      : top
        ? "font-semibold text-nav-text hover:bg-nav-hover hover:text-nav-strong"
        : "font-medium text-nav-sub hover:text-nav-strong";

  const row = `
    group flex w-full items-center gap-2 rounded-lg px-[10px] text-left
    transition-colors duration-200 ${tone}
    ${top ? "h-[46px] text-nav-item" : "h-10 text-nav-subitem"}
  `;

  const contents = (
    <>
      {top ? (
        <NavIcon item={item} dimmed={!!blockedReason} />
      ) : (
        <span
          aria-hidden="true"
          className={`h-[7px] w-[7px] shrink-0 rounded-full border-[1.5px] ${
            active && !blockedReason ? "border-nav-primary bg-nav-primary" : "border-nav-muted"
          }`}
        />
      )}

      {/* If cut short, the full label shows on hover (blocked rows show it in their Hint). */}
      <span className="min-w-0 flex-1 truncate" title={blockedReason ? undefined : label}>
        {label}
      </span>

      {item.badge && (
        <span className={navBadge}>{t(item.badge)}</span>
      )}

      {children && (
        <ChevronRight
          aria-hidden="true"
          size={18}
          strokeWidth={1.75}
          className={`-mr-1.5 shrink-0 text-nav-muted transition-transform duration-200 group-hover:text-nav-strong ${
            open ? "rotate-90" : ""
          }`}
        />
      )}
    </>
  );

  return (
    <>
      {blockedReason ? (
        /*
         * Focusable, so keyboard users reach the reason too; activating
         * it does nothing.
         */
        <Hint
          align="middle"
          content={
            /* The label too: next to a badge it may be cut short. */
            <>
              <div className="font-semibold text-nav-strong">{label}</div>
              <div className="text-nav-muted">{blockedReason}</div>
            </>
          }
        >
          <span role="link" aria-disabled="true" tabIndex={0} className={row}>
            {contents}
            <span className="sr-only">. {blockedReason}</span>
          </span>
        </Hint>
      ) : children ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => ctx.onToggle(depth, item.labelKey)}
          className={row}
        >
          {contents}
        </button>
      ) : href ? (
        <NavLink to={href} className={row}>
          {contents}
        </NavLink>
      ) : null}

      {children && (
        /*
         * grid-rows 0fr -> 1fr animates to the list's natural height
         * without measuring it. `inert` keeps a closed group's links out
         * of the tab order and away from screen readers.
         */
        <div
          id={id}
          inert={!open}
          className={`grid transition-[grid-template-rows] duration-200 ease-out ${
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <ul className="min-h-0 overflow-hidden pl-4">
            {children.map((child) => (
              <li key={child.labelKey}>
                <SidebarItem item={child} depth={depth + 1} ctx={ctx} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
