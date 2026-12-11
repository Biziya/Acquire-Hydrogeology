import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  holeTypeNameOf,
  searchTextOf,
  type HoleOption,
} from "#shared/utils/holeOptions.ts";

type HoleComboboxProps = {
  options: HoleOption[];
  /** Hole ids that occur under more than one project in `options`. */
  ambiguousHoleIds: Set<string>;
  selectedKey: string;
  onChange: (key: string) => void;
  disabled?: boolean;
  isLoading?: boolean;
};

/** Filterable combobox of the holes the selector's filters leave. */
export function HoleCombobox({
  options,
  ambiguousHoleIds,
  selectedKey,
  onChange,
  disabled = false,
  isLoading = false,
}: HoleComboboxProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedOption = options.find((option) => option.key === selectedKey);

  /**
   * What the field shows for a chosen hole.
   *
   * Just the hole id: the project is its own filter now, so repeating
   * it on every row was noise. The exception is a hole id that two
   * projects share with no project filter set - without the project
   * those two rows would be indistinguishable.
   */
  const labelFor = (option: HoleOption) =>
    ambiguousHoleIds.has(option.hole.holeId)
      ? `${option.hole.holeId} - ${option.project.projectId}`
      : option.hole.holeId;

  // Built once per hole list, not once per hole on every keystroke.
  const searchTexts = useMemo(() => options.map(searchTextOf), [options]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;

    // The project and the type stay searchable even though neither is
    // shown, so typing a project code still narrows the list.
    return options.filter((_, index) => searchTexts[index].includes(q));
  }, [options, searchTexts, query]);

  const close = () => {
    setIsOpen(false);
    setQuery("");
  };

  // Close when clicking outside
  useEffect(() => {
    const handleMouseDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, []);

  // Close if the field becomes disabled while open
  useEffect(() => {
    if (disabled) close();
  }, [disabled]);

  // Keep the highlighted option in view while using arrow keys
  useEffect(() => {
    listRef.current?.children[activeIndex]?.scrollIntoView({
      block: "nearest",
    });
  }, [activeIndex]);

  const selectOption = (option: HoleOption) => {
    onChange(option.key);
    close();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setIsOpen(true);
        setActiveIndex((i) => Math.min(i + 1, filteredOptions.length - 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
        if (isOpen && filteredOptions[activeIndex]) {
          event.preventDefault();
          selectOption(filteredOptions[activeIndex]);
        }
        break;
      case "Escape":
        close();
        break;
      case "Tab":
        close();
        break;
    }
  };

  const inputValue = isOpen
    ? query
    : selectedOption
      ? labelFor(selectedOption)
      : "";

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        type="text"
        role="combobox"
        aria-expanded={isOpen}
        aria-autocomplete="list"
        disabled={disabled}
        value={inputValue}
        placeholder={
          isLoading
            ? "Loading holes..."
            : selectedOption
              ? labelFor(selectedOption)
              : "Search or select a hole"
        }
        onFocus={() => {
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onClick={() => setIsOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
        className="
          h-10 w-full rounded-lg border border-slate-300 bg-white pl-3 pr-16
          text-sm text-slate-800 outline-none transition
          placeholder:text-slate-400
          focus:border-blue-500 focus:ring-2 focus:ring-blue-100
          disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400
        "
      />

      {/* Clear button + chevron */}
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center gap-1 pr-3">
        {selectedKey && !disabled && (
          <button
            type="button"
            aria-label={t("ui.clearSelection")}
            onMouseDown={(event) => {
              event.preventDefault();
              onChange("");
              close();
            }}
            className="pointer-events-auto rounded px-1 text-slate-400 hover:text-slate-700"
          >
            ×
          </button>
        )}
        <svg
          className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </div>

      {isOpen && !disabled && (
        <ul
          ref={listRef}
          role="listbox"
          className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg"
        >
          {filteredOptions.length === 0 ? (
            <li className="px-3 py-2 text-slate-400"><LocalizedText messageKey="ui.noMatchingHoles" /></li>
          ) : (
            filteredOptions.map((option, index) => {
              const isActive = index === activeIndex;
              const isSelected = option.key === selectedKey;

              return (
                <li
                  key={option.key}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(event) => {
                    event.preventDefault(); // keep focus on the input
                    selectOption(option);
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`
                    flex cursor-pointer items-center justify-between px-3 py-2
                    ${isActive ? "bg-blue-50 text-blue-700" : "text-slate-800"}
                    ${isSelected ? "font-semibold" : ""}
                  `}
                >
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="truncate">{option.hole.holeId}</span>

                    {ambiguousHoleIds.has(option.hole.holeId) && (
                      <span className="shrink-0 text-xs text-slate-400">
                        {option.project.projectId}
                      </span>
                    )}

                    {holeTypeNameOf(option) && (
                      <span className="shrink-0 text-xs text-slate-400">
                        {holeTypeNameOf(option)}
                      </span>
                    )}
                  </span>
                  {isSelected && <span className="text-blue-600">✓</span>}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
