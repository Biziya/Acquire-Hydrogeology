import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * A select you can type into.
 *
 * The phase column carries 25 options, which is past the point where a
 * plain <select> is usable: finding "Standby - Gel & Head Cement curing"
 * means scrolling a list with five near-identical "Standby -" entries in
 * it. Typing two letters is faster than any amount of scrolling.
 *
 * The list is rendered through a portal rather than positioned inside
 * the trigger's own stacking context. The entries table lives in an
 * `overflow-x-auto` container, and CSS resolves the other axis to `auto`
 * whenever one axis is not `visible`, so an absolutely positioned menu
 * would be clipped by the table's own scroll box - it would open inside
 * the table and be cut off at its edge.
 */

export type SearchableOption = {
  value: string;
  label: string;
  /** Optional heading the option is filed under. */
  group?: string;
  /** Shown dimmed on the right, e.g. a bag weight. */
  hint?: string;
};

type SearchableSelectProps = {
  value: string | null;
  options: SearchableOption[];
  onChange: (value: string | null) => void;

  placeholder?: string;
  /** Label for the entry that clears the field. */
  emptyLabel?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
};

const MENU_MAX_HEIGHT = 288;

export function SearchableSelect({
  value,
  options,
  onChange,
  placeholder = "Select…",
  emptyLabel = "None",
  disabled = false,
  className = "",
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
}: SearchableSelectProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = options.find((option) => option.value === value) ?? null;

  /** Matches on label and group, so "curing" finds the Curing phases. */
  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (trimmed === "") return options;

    return options.filter((option) =>
      `${option.label} ${option.group ?? ""}`.toLowerCase().includes(trimmed),
    );
  }, [options, query]);

  /*
   * The clear entry is part of the list rather than a separate control,
   * so Enter on it behaves like Enter on any other row. Index 0 when
   * present, which is why the offsets below exist.
   */
  const showClear = value !== null && query.trim() === "";
  const rowCount = filtered.length + (showClear ? 1 : 0);

  function place() {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();

    // Opens upward when there is not room below, so a row near the
    // bottom of a long log does not open off-screen.
    const spaceBelow = window.innerHeight - rect.bottom;
    const opensUp = spaceBelow < MENU_MAX_HEIGHT && rect.top > spaceBelow;

    setPosition({
      top: opensUp ? rect.top - Math.min(MENU_MAX_HEIGHT, rect.top) : rect.bottom,
      left: rect.left,
      width: Math.max(rect.width, 240),
    });
  }

  useLayoutEffect(() => {
    if (!isOpen) return;

    place();

    // `true` to catch scrolling of the table's own container, not just
    // the window, otherwise the menu detaches from its row.
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);

    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) searchRef.current?.focus();
  }, [isOpen]);

  // Click outside closes. Checked against both the trigger and the menu
  // because the menu is not a descendant of the trigger in the DOM.
  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;

      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }

      close();
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isOpen]);

  function open() {
    if (disabled) return;

    setQuery("");
    setActiveIndex(0);
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
    setQuery("");
  }

  function choose(index: number) {
    if (showClear && index === 0) {
      onChange(null);
      close();
      triggerRef.current?.focus();
      return;
    }

    const option = filtered[showClear ? index - 1 : index];
    if (!option) return;

    onChange(option.value);
    close();
    triggerRef.current?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      triggerRef.current?.focus();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => Math.min(current + 1, rowCount - 1));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      choose(activeIndex);
    }
  }

  // Keeps the highlighted row in view while arrowing through a long list.
  useEffect(() => {
    if (!isOpen) return;

    menuRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, isOpen]);

  let renderedGroup: string | undefined;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={(event) => {
          if (!isOpen && (event.key === "ArrowDown" || event.key === "Enter")) {
            event.preventDefault();
            open();
          }
        }}
        className={`
          flex h-7 w-full items-center justify-between gap-1 rounded border
          border-[var(--color-rule)] bg-white px-2 text-left text-xs
          text-[var(--color-ink)]
          hover:border-[var(--color-rule-strong)]
          disabled:cursor-not-allowed disabled:bg-[var(--color-sheet-sunken)]
          ${className}
        `}
      >
        <span
          className={`truncate ${selected ? "" : "text-[var(--color-ink-faint)]"}`}
        >
          {selected?.label ?? placeholder}
        </span>

        <span aria-hidden className="shrink-0 text-[var(--color-ink-faint)]">
          ▾
        </span>
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            onKeyDown={handleKeyDown}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              width: position.width,
              maxHeight: MENU_MAX_HEIGHT,
            }}
            className="z-50 flex flex-col overflow-hidden rounded-md border border-[var(--color-rule-strong)] bg-white shadow-lg"
          >
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={t("ui.typeToFilter")}
              className="border-b border-[var(--color-rule)] px-2 py-1.5 text-xs outline-none"
            />

            <div className="min-h-0 flex-1 overflow-y-auto py-1">
              {rowCount === 0 && (
                <p className="px-2 py-3 text-center text-[11px] text-[var(--color-ink-faint)]">
                  {t("dynamic.searchNoMatches", { query })}
                </p>
              )}

              {showClear && (
                <button
                  type="button"
                  data-index={0}
                  role="option"
                  aria-selected={false}
                  onMouseEnter={() => setActiveIndex(0)}
                  onClick={() => choose(0)}
                  className={`
                    block w-full px-2 py-1.5 text-left text-xs italic
                    text-[var(--color-ink-faint)]
                    ${activeIndex === 0 ? "bg-[var(--color-accent-soft)]" : ""}
                  `}
                >
                  {emptyLabel}
                </button>
              )}

              {filtered.map((option, index) => {
                const rowIndex = showClear ? index + 1 : index;
                const isActive = rowIndex === activeIndex;

                // Group headings only while unfiltered: once the list is
                // narrowed the headings outnumber the results.
                const heading =
                  query.trim() === "" && option.group !== renderedGroup
                    ? option.group
                    : undefined;

                renderedGroup = option.group;

                return (
                  <div key={option.value}>
                    {heading && (
                      <p className="px-2 pb-0.5 pt-2 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-ink-faint)]">
                        {heading}
                      </p>
                    )}

                    <button
                      type="button"
                      data-index={rowIndex}
                      role="option"
                      aria-selected={option.value === value}
                      onMouseEnter={() => setActiveIndex(rowIndex)}
                      onClick={() => choose(rowIndex)}
                      className={`
                        flex w-full items-center justify-between gap-2 px-2 py-1.5
                        text-left text-xs
                        ${isActive ? "bg-[var(--color-accent-soft)]" : ""}
                        ${
                          option.value === value
                            ? "font-semibold text-[var(--color-ink)]"
                            : "text-[var(--color-ink)]"
                        }
                      `}
                    >
                      <span className="truncate">{option.label}</span>

                      {option.hint && (
                        <span className="shrink-0 text-[10px] tabular text-[var(--color-ink-faint)]">
                          {option.hint}
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
