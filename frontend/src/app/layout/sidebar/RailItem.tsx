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

import type { NavItem } from "../menuItems.ts";
import { SidebarItem } from "./SidebarItem.tsx";
import { NavIcon } from "./NavIcon.tsx";
import type { SidebarContext } from "./sidebarResolve.ts";
import { navSectionTitle, navTooltip } from "./styles.ts";

/**
 * A top-level entry on the collapsed rail: an icon, a tooltip with its
 * name, and - for a group - a flyout panel with the group's pages.
 *
 * The tooltip and flyout are portalled to <body> and positioned from the
 * row's rectangle, because the rail's own scroll container would clip
 * anything that sticks out past its 72px.
 */
export function RailItem({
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
