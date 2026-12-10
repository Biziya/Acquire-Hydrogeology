import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
// DrillholeSelector.tsx

import { useEffect, useMemo, useRef, useState } from "react";

import {
  ambiguousHoleIds,
  buildHoleOptions,
  campaignNames,
  filterHoleOptions,
  holeFilterSummary,
  holeTypeNames,
  holeTypeNameOf,
  projectsWithHoles,
  searchTextOf,
  usableFilter,
  type HoleOption,
} from "#shared/utils/holeOptions.ts";

import type { Project, Drillhole } from "#shared/types/common.types.ts";

type Props = {
  projects: Project[];
  selectedHoleKey: string;
  isProjectsLoading: boolean;
  isEditing: boolean;
  projectsError?: string | null;

  onChangeHole: (value: string) => void;
  onApplyHole: (project: Project, hole: Drillhole) => void;
  onReloadProjects: () => void;
};

/** A filter select, styled to match the combobox beside it. */
function FilterSelect({
  label,
  value,
  onChange,
  disabled,
  anyLabel,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  anyLabel: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="min-w-[160px]">
      <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </label>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="
          h-10 w-full rounded-lg border border-slate-300 bg-white px-2
          text-sm text-slate-800 outline-none transition
          focus:border-blue-500 focus:ring-2 focus:ring-blue-100
          disabled:cursor-not-allowed disabled:bg-slate-50
          disabled:text-slate-400
        "
      >
        <option value="">{anyLabel}</option>

        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function DrillholeSelector({
  projects,
  selectedHoleKey,
  isProjectsLoading,
  isEditing,
  projectsError,
  onChangeHole,
  onApplyHole,
  onReloadProjects,
}: Props) {
  const { t } = useTranslation();
  const [projectFilter, setProjectFilter] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("");
  const [holeTypeFilter, setHoleTypeFilter] = useState("");

  const allOptions = useMemo(() => buildHoleOptions(projects), [projects]);

  const projectChoices = useMemo(
    () => projectsWithHoles(allOptions),
    [allOptions],
  );

  /*
   * The three filters cascade: the project decides which campaigns
   * exist, and the campaign decides which hole types do. Each list is
   * built from what the ones above it leave, so picking a project
   * never leaves a campaign or a type in the box that matches none of
   * its holes.
   */
  const withinProject = useMemo(
    () => filterHoleOptions(allOptions, { projectId: projectFilter }),
    [allOptions, projectFilter],
  );

  const campaignChoices = useMemo(
    () => campaignNames(withinProject),
    [withinProject],
  );

  const campaign = usableFilter(campaignFilter, campaignChoices);

  const withinCampaign = useMemo(
    () => filterHoleOptions(withinProject, { campaign }),
    [withinProject, campaign],
  );

  const typeChoices = useMemo(
    () => holeTypeNames(withinCampaign),
    [withinCampaign],
  );

  const holeType = usableFilter(holeTypeFilter, typeChoices);

  const holeOptions = useMemo(
    () => filterHoleOptions(withinCampaign, { holeTypeName: holeType }),
    [withinCampaign, holeType],
  );

  /*
   * Only the holes still on the list can be shown without a project
   * beside them; two projects sharing a hole id would otherwise put
   * two identical rows in front of the user.
   */
  const ambiguous = useMemo(() => ambiguousHoleIds(holeOptions), [holeOptions]);

  /*
   * A pending hole that the new filters exclude is dropped rather than
   * left invisibly selected - Apply would otherwise act on a hole the
   * user can no longer see.
   */
  const isPendingVisible =
    !selectedHoleKey ||
    holeOptions.some((option) => option.key === selectedHoleKey);

  useEffect(() => {
    if (!isPendingVisible) onChangeHole("");
    // onChangeHole is stable in practice; re-running on it would fight
    // the parent's own state updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPendingVisible]);

  /*
   * A campaign or type the filters above have made impossible is
   * cleared, so the box shows "All" rather than a value that is no
   * longer being applied.
   */
  useEffect(() => {
    if (campaignFilter && campaignFilter !== campaign) setCampaignFilter("");
  }, [campaign, campaignFilter]);

  useEffect(() => {
    if (holeTypeFilter && holeTypeFilter !== holeType) setHoleTypeFilter("");
  }, [holeType, holeTypeFilter]);

  const selectedHoleOption = holeOptions.find(
    (option) => option.key === selectedHoleKey,
  );

  /** How many holes the filters leave, shown only once one is set. */
  const filterSummary =
    isEditing || isProjectsLoading || (!projectFilter && !holeTypeFilter)
      ? null
      : holeFilterSummary(holeOptions.length);

  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-3">
        {/*
          Project and hole type narrow the list before the user starts
          typing. With a project chosen the hole id stands on its own,
          which is why the dropdown no longer repeats it.
        */}
        <FilterSelect
          label={t("sheet.project")}
          value={projectFilter}
          onChange={setProjectFilter}
          disabled={isEditing || isProjectsLoading}
          anyLabel="All projects"
          options={projectChoices.map((project) => ({
            value: project.projectId,
            label: project.projectId,
          }))}
        />

        <FilterSelect
          label={t("ui.campaign")}
          value={campaign}
          onChange={setCampaignFilter}
          disabled={isEditing || isProjectsLoading || campaignChoices.length === 0}
          anyLabel="All campaigns"
          options={campaignChoices.map((name) => ({
            value: name,
            label: name,
          }))}
        />

        <FilterSelect
          label={t("ui.holeType")}
          value={holeType}
          onChange={setHoleTypeFilter}
          disabled={isEditing || isProjectsLoading || typeChoices.length === 0}
          anyLabel="All types"
          options={typeChoices.map((name) => ({ value: name, label: name }))}
        />

        <div className="min-w-[280px] flex-1">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            <LocalizedText messageKey="ui.holes" /></label>

          <HoleCombobox
            options={holeOptions}
            ambiguousHoleIds={ambiguous}
            selectedKey={selectedHoleKey}
            onChange={onChangeHole}
            disabled={isEditing || isProjectsLoading}
            isLoading={isProjectsLoading}
          />
        </div>

        <button
          onClick={() => {
            if (!selectedHoleOption) return;

            onApplyHole(selectedHoleOption.project, selectedHoleOption.hole);
          }}
          disabled={!selectedHoleOption || isEditing || isProjectsLoading}
          className="
            h-10 cursor-pointer rounded-lg bg-slate-900 px-4 text-sm
            font-semibold text-white shadow-sm
            hover:bg-slate-800
            disabled:cursor-not-allowed disabled:opacity-50
          "
        >
          <LocalizedText messageKey="ui.applyHole" /></button>

        {projectsError && (
          <button
            onClick={onReloadProjects}
            disabled={isEditing}
            className="
              h-10 cursor-pointer rounded-lg bg-red-600 px-4 text-sm
              font-semibold text-white shadow-sm
              hover:bg-red-700
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <LocalizedText messageKey="ui.retry" /></button>
        )}
      </div>

      {/*
        Messages live under the controls, not inside the Holes column.
        Inside it they changed that column's height, and because the row
        is bottom-aligned the filters and the Apply button slid out of
        line with the input the moment a filter was set.
      */}
      {(isEditing || filterSummary || projectsError) && (
        <div className="mt-2 space-y-1">
          {isEditing && (
            <p className="text-xs font-medium text-amber-600">
              <LocalizedText messageKey="ui.saveOrCancelEditingBeforeSelectingAnother" /></p>
          )}

          {filterSummary && (
            <p className="text-xs text-slate-500">{filterSummary}</p>
          )}

          {projectsError && (
            <p className="text-xs font-medium text-red-600">{projectsError}</p>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Filterable combobox                                                 */
/* ------------------------------------------------------------------ */

type HoleComboboxProps = {
  options: HoleOption[];
  /** Hole ids that occur under more than one project in `options`. */
  ambiguousHoleIds: Set<string>;
  selectedKey: string;
  onChange: (key: string) => void;
  disabled?: boolean;
  isLoading?: boolean;
};

function HoleCombobox({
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

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;

    // The project and the type stay searchable even though neither is
    // shown, so typing a project code still narrows the list.
    return options.filter((option) => searchTextOf(option).includes(q));
  }, [options, query]);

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
