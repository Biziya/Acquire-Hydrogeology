import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useMemo, useState } from "react";

import type { SummaryTarget } from "../hooks/useSummary";

/**
 * Which wells the Summary reports on.
 *
 * A native multi-select would do the job in a quarter of the code, but
 * it hides the current choice behind a scrollbar and needs ctrl-click
 * to add one well without losing the rest - which is exactly the
 * operation this page is for. Checkboxes say what is on and what is
 * off at a glance.
 *
 * It lives in a <details>, so it opens and closes without any
 * outside-click handling, and closes on Escape for free.
 */

type Props = {
  /** Every hole in the chosen scope, already ordered. */
  available: SummaryTarget[];
  /** The ids currently reported on. */
  selectedIds: Set<string>;
  onChange: (selectedIds: Set<string>) => void;
  /** Whether the scope spans more than one project. */
  showProject: boolean;
  disabled?: boolean;
};

export function SummaryWellPicker({
  available,
  selectedIds,
  onChange,
  showProject,
  disabled = false,
}: Props) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState("");
  // The list (thousands of rows) is only mounted while the picker is open.
  const [open, setOpen] = useState(false);

  const visible = useMemo(() => {
    const needle = filter.trim().toLowerCase();

    if (!needle) return available;

    return available.filter(
      (target) =>
        target.hole.holeId.toLowerCase().includes(needle) ||
        target.project.projectId.toLowerCase().includes(needle),
    );
  }, [available, filter]);

  const allSelected =
    available.length > 0 && selectedIds.size === available.length;

  function toggle(holeId: string) {
    const next = new Set(selectedIds);

    if (next.has(holeId)) {
      next.delete(holeId);
    } else {
      next.add(holeId);
    }

    onChange(next);
  }

  /*
   * Select-all works on what is currently filtered, not on everything.
   * Typing "IZO_456" and choosing All is the fastest way to pick one
   * campaign out of several, and selecting the hidden wells too would
   * make that useless.
   */
  function selectAllVisible() {
    const next = new Set(selectedIds);

    for (const target of visible) next.add(target.hole.holeId);

    onChange(next);
  }

  function clearVisible() {
    const next = new Set(selectedIds);

    for (const target of visible) next.delete(target.hole.holeId);

    onChange(next);
  }

  const label = allSelected
    ? t("dynamic.summaryAllWells", { count: available.length })
    : selectedIds.size === 0
      ? t("dynamic.summaryNoWells")
      : t("dynamic.summarySelectedWells", { selected: selectedIds.size, total: available.length });

  return (
    <details
      className="relative"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary
        className={`
          flex h-9 cursor-pointer list-none items-center gap-2 rounded-md
          border border-[var(--color-rule)] bg-[var(--color-sheet)]
          px-3 text-sm text-[var(--color-ink)]
          hover:border-[var(--color-rule-strong)]
          ${disabled ? "pointer-events-none opacity-45" : ""}
        `}
      >
        {label}
        <span aria-hidden="true" className="text-[10px]">
          ▾
        </span>
      </summary>

      <div
        className="
          absolute right-0 z-40 mt-1 w-[320px] rounded-lg
          border border-[var(--color-rule)] bg-[var(--color-sheet)]
          p-2 shadow-lg
        "
      >
        <input
          type="text"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder={t("ui.filterWells")}
          className="
            mb-2 h-8 w-full rounded-md border border-[var(--color-rule)]
            bg-[var(--color-sheet)] px-2 text-xs text-[var(--color-ink)]
            focus:border-[var(--color-accent)]
          "
        />

        <div className="mb-2 flex items-center gap-2 border-b border-[var(--color-rule)] pb-2">
          <button
            type="button"
            onClick={selectAllVisible}
            className="rounded px-2 py-1 text-[11px] font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
          >
            Select {filter.trim() ? "filtered" : "all"}
          </button>

          <button
            type="button"
            onClick={clearVisible}
            className="rounded px-2 py-1 text-[11px] font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-sheet-sunken)]"
          >
            Clear {filter.trim() ? "filtered" : "all"}
          </button>

          <span className="ml-auto text-[11px] tabular text-[var(--color-ink-faint)]">
            {visible.length} shown
          </span>
        </div>

        <ul className="max-h-[320px] space-y-0.5 overflow-y-auto">
          {visible.length === 0 && (
            <li className="px-2 py-3 text-center text-[11px] text-[var(--color-ink-faint)]">
              <LocalizedText messageKey="ui.noWellsMatchThatFilter" /></li>
          )}

          {open && visible.map((target) => {
            const holeId = target.hole.holeId;

            return (
              <li key={holeId}>
                <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 hover:bg-[var(--color-sheet-sunken)]">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(holeId)}
                    onChange={() => toggle(holeId)}
                    className="h-3.5 w-3.5 accent-[var(--color-accent)]"
                  />

                  <span className="min-w-0 flex-1 truncate text-[12px] text-[var(--color-ink)]">
                    {holeId}
                  </span>

                  {showProject && (
                    <span className="shrink-0 text-[10px] text-[var(--color-ink-faint)]">
                      {target.project.projectId}
                    </span>
                  )}
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
}
