import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { NavLink } from "react-router-dom";
import { ChevronRight } from "lucide-react";

import { useTranslation } from "../../../i18n/useTranslation.ts";
import { visibleInstructionSheets } from "../../../utils/reamingVisibility.ts";
import { matchesPath, type NavItem } from "../menuItems.ts";
import { Hint } from "./Hint.tsx";
import { navDisabled, navSectionTitle, navTooltip } from "./styles.ts";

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

/**
 * A top-level entry's icon: its emoji on a 32px colored square, the
 * same size on the expanded and the collapsed rail. A disabled entry
 * dims only its tile; its label stays readable in the disabled color.
 */
function NavIcon({ item, dimmed }: { item: NavItem; dimmed: boolean }) {
  if (!item.icon) return null;

  return (
    <span
      aria-hidden="true"
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[16px] leading-none ${
        item.tile ?? "bg-slate-700"
      } ${dimmed ? "opacity-50" : ""}`}
    >
      {item.icon}
    </span>
  );
}

/** What one entry resolves to, once the applied hole is known. */
function resolve(item: NavItem, ctx: SidebarContext, t: (key: NavItem["labelKey"]) => string) {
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
    href: item.to ?? (item.slug && ctx.holeId ? `/${item.slug}/${ctx.holeId}` : undefined),
  };
}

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
        ctx={ctx}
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

      <span className="min-w-0 flex-1 truncate">{label}</span>

      {item.badge && (
        <span className="rounded bg-green-500/15 px-1.5 py-0.5 text-[12px] font-medium leading-none text-green-400">
          {item.badge}
        </span>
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
        <Hint align="middle" content={blockedReason}>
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

/**
 * A top-level entry on the collapsed rail: an icon, a tooltip with its
 * name, and - for a group - a flyout panel with the group's pages.
 *
 * The tooltip and flyout are portalled to <body> and positioned from the
 * row's rectangle, because the rail's own scroll container would clip
 * anything that sticks out past its 72px.
 */
function RailItem({
  item,
  label,
  childItems,
  active,
  blockedReason,
  href,
  ctx,
}: {
  item: NavItem;
  label: string;
  childItems: NavItem[] | undefined;
  active: boolean;
  blockedReason: string | undefined;
  href: string | undefined;
  ctx: SidebarContext;
}) {
  const flyoutId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const flyout = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);

  /** Where the popup sits, or null when none is shown. */
  const [pos, setPos] = useState<{ top: number; left: number; mid: number } | null>(null);
  /** Opened by a click: stays open when the pointer wanders off. */
  const [pinned, setPinned] = useState(false);

  const isGroup = !!childItems && !blockedReason;

  function show() {
    window.clearTimeout(hideTimer.current);
    const rect = wrap.current?.getBoundingClientRect();
    if (rect) setPos({ top: rect.top, left: rect.right + 8, mid: rect.top + rect.height / 2 });
  }

  function hide() {
    window.clearTimeout(hideTimer.current);
    setPos(null);
    setPinned(false);
  }

  function hideSoon() {
    if (pinned) return;
    window.clearTimeout(hideTimer.current);
    // A short grace period so the pointer can cross the gap to the flyout.
    hideTimer.current = window.setTimeout(() => setPos(null), 150);
  }

  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  // A click anywhere else closes an open flyout.
  useEffect(() => {
    if (!pos || !isGroup) return;

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (wrap.current?.contains(target) || flyout.current?.contains(target)) return;
      hide();
    }

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [pos, isGroup]);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && pos) {
      event.stopPropagation();
      hide();
      button.current?.focus();
    }
  }

  function onButtonClick(event: MouseEvent) {
    if (pinned) {
      hide();
      return;
    }

    show();
    setPinned(true);

    // Opened from the keyboard (no pointer, so detail is 0): the flyout
    // lives at the end of <body>, so move focus into it explicitly.
    if (event.detail === 0) {
      requestAnimationFrame(() => flyout.current?.querySelector<HTMLElement>("a, button")?.focus());
    }
  }

  const tone = blockedReason
    ? "cursor-not-allowed"
    : active
      ? "bg-nav-active"
      : "hover:bg-nav-hover";

  const row = `relative mx-auto flex h-[46px] w-12 items-center justify-center rounded-lg transition-colors duration-200 ${tone}`;

  const contents = (
    <>
      <NavIcon item={item} dimmed={!!blockedReason} />
      <span className="sr-only">{label}</span>
      {item.badge && (
        <span
          aria-hidden="true"
          className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-green-400"
        />
      )}
    </>
  );

  let popup: ReactNode = null;

  if (pos && isGroup) {
    popup = (
      <div
        ref={flyout}
        id={flyoutId}
        data-nav
        aria-label={label}
        onMouseEnter={show}
        onMouseLeave={hideSoon}
        // Following a link closes the flyout.
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) hide();
        }}
        style={{ top: pos.top, left: pos.left, maxHeight: window.innerHeight - pos.top - 8 }}
        className="fixed z-50 w-60 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 py-2 shadow-xl shadow-black/40"
      >
        <div className={`px-[18px] pb-2 pt-1 ${navSectionTitle}`}>
          {label}
        </div>
        <ul className="px-2">
          {childItems.map((child) => (
            <li key={child.labelKey}>
              <SidebarItem item={child} depth={1} ctx={{ ...ctx, collapsed: false }} />
            </li>
          ))}
        </ul>
      </div>
    );
  } else if (pos) {
    popup = (
      <div
        role="tooltip"
        style={{ top: pos.mid, left: pos.left }}
        className={`${navTooltip} -translate-y-1/2`}
      >
        <div className="text-nav-item font-semibold text-nav-text">{label}</div>
        {blockedReason && <div className="text-nav-status text-nav-muted">{blockedReason}</div>}
      </div>
    );
  }

  return (
    <div
      ref={wrap}
      onMouseEnter={show}
      onMouseLeave={hideSoon}
      onFocus={isGroup ? undefined : show}
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (next && (wrap.current?.contains(next) || flyout.current?.contains(next))) return;
        hide();
      }}
      onKeyDown={onKeyDown}
    >
      {blockedReason ? (
        <span role="link" aria-disabled="true" tabIndex={0} className={row}>
          {contents}
          <span className="sr-only">. {blockedReason}</span>
        </span>
      ) : isGroup ? (
        <button
          ref={button}
          type="button"
          aria-expanded={!!pos}
          aria-controls={flyoutId}
          aria-haspopup="true"
          onClick={onButtonClick}
          className={row}
        >
          {contents}
        </button>
      ) : href ? (
        <NavLink to={href} className={row}>
          {contents}
        </NavLink>
      ) : null}

      {popup && createPortal(popup, document.body)}
    </div>
  );
}
