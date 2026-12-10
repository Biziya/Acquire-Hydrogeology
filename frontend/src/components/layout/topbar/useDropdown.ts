import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { useLocation } from "react-router-dom";

const ITEM_SELECTOR = '[role^="menuitem"]:not([disabled])';

/**
 * Open/close behaviour shared by the top bar's menus.
 *
 * Opening moves focus to the first item; Escape closes and puts focus
 * back on the trigger; so does picking an item (via `close`). A click
 * outside, tabbing away, or navigating to another page closes it too.
 * Arrow keys, Home and End move between items.
 */
export function useDropdown() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on route change.
  const { pathname } = useLocation();
  const [seenPath, setSeenPath] = useState(pathname);
  const [refocus, setRefocus] = useState(false);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    if (open) setRefocus(true);
    setOpen(false);
  }

  useEffect(() => {
    if (!refocus) return;
    setRefocus(false);
    triggerRef.current?.focus();
  }, [refocus]);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;

    // The first item, or the panel itself when it has none (a read-only card).
    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current;
      (panel?.querySelector<HTMLElement>(ITEM_SELECTOR) ?? panel)?.focus();
    });

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
      // Back to the trigger, unless the click put focus somewhere useful.
      // The browser moves focus after this event, so look once it has.
      window.setTimeout(() => {
        const active = document.activeElement;
        if (!active || active === document.body) triggerRef.current?.focus();
      }, 0);
    }

    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function onPanelKeyDown(event: KeyboardEvent<HTMLElement>) {
    const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(event.key) || !panelRef.current) return;

    const items = [...panelRef.current.querySelectorAll<HTMLElement>(ITEM_SELECTOR)];
    if (items.length === 0) return;

    event.preventDefault();
    const current = items.indexOf(document.activeElement as HTMLElement);
    const last = items.length - 1;

    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? last
          : event.key === "ArrowDown"
            ? current >= last ? 0 : current + 1
            : current <= 0 ? last : current - 1;

    items[next].focus();
  }

  function onPanelBlur(event: FocusEvent<HTMLElement>) {
    const next = event.relatedTarget as Node | null;
    if (!next) return; // focus left the window, or went to a non-focusable spot
    if (panelRef.current?.contains(next) || triggerRef.current?.contains(next)) return;
    setOpen(false);
  }

  return {
    open,
    toggle: () => setOpen((value) => !value),
    close,
    triggerRef,
    panelRef,
    panelProps: { ref: panelRef, onKeyDown: onPanelKeyDown, onBlur: onPanelBlur },
  };
}
