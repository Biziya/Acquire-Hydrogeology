import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useEffect, useMemo, useState } from "react";

import {
  deleteReferenceRow,
  fetchReferenceDefinitions,
  fetchReferenceRows,
  saveReferenceRow,
} from "../api/referenceTable.api";

import { Button } from "#shared/ui/Button.tsx";
import { StatusBanner, EmptyState } from "#shared/ui/StatusBanner.tsx";
import { NumericInput } from "#shared/form/NumericInput.tsx";
import { useSaveStatus } from "#shared/hooks/useSaveStatus.ts";
import { useUnsavedChanges } from "#shared/hooks/useUnsavedChanges.ts";

import { createId } from "#shared/utils/createId.ts";
import {
  buildLookupOptions,
  coerceLookupValue,
  lookupFor,
} from "../utils/referenceLookup.ts";
import {
  codedOptionsFor,
  codedOptionsWithCurrent,
  isMultiValueColumn,
  multiOptionsWithCurrent,
  optionsFor,
  optionsWithCurrent,
  parseMultiValue,
  toggleMultiValue,
} from "../utils/referenceColumnOptions.ts";

import type {
  ReferenceColumn,
  ReferenceRow,
  ReferenceTableDefinition,
} from "../types/referenceTable.types";

/**
 * The masterfile's 99_Reference_Tables sheet, editable.
 *
 * Nothing here is hard-coded: the backend's registry describes every
 * table and its columns, and the editor is built from that. A lookup
 * added to the registry appears here with no change to this file, which
 * is the point — there are two dozen of these tables and they differ
 * only in their columns.
 */

const NEW_ROW_PREFIX = "new:";

function isNewRow(id: string) {
  return id.startsWith(NEW_ROW_PREFIX);
}

export function ReferenceTablesPage() {
  const { t } = useTranslation();
  const [definitions, setDefinitions] = useState<ReferenceTableDefinition[]>([]);
  const [group, setGroup] = useState<string | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const [rows, setRows] = useState<ReferenceRow[]>([]);
  const [original, setOriginal] = useState<ReferenceRow[]>([]);

  /*
   * Rows of the tables this one points at, keyed by registry key.
   *
   * A Department dropdown needs Department's rows, which are a
   * different table from the one being edited. Loaded per selected
   * table and cached here for as long as the page lives - these lists
   * are short and change rarely, and refetching them on every render
   * of a cell would be one request per row.
   */
  const [lookupRows, setLookupRows] = useState<Record<string, ReferenceRow[]>>(
    {},
  );

  const [isLoadingDefinitions, setIsLoadingDefinitions] = useState(true);
  const [isLoadingRows, setIsLoadingRows] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { status, runSave, clearStatus } = useSaveStatus({
    successMessage: "Reference table saved.",
  });

  const groups = useMemo(
    () => [...new Set(definitions.map((definition) => definition.group))],
    [definitions],
  );

  const inGroup = useMemo(
    () => definitions.filter((definition) => definition.group === group),
    [definitions, group],
  );

  const active = definitions.find((definition) => definition.key === activeKey);

  const isDirty = useMemo(
    () => JSON.stringify(rows) !== JSON.stringify(original),
    [rows, original],
  );

  useUnsavedChanges({
    isDirty,
    message:
      "This reference table has unsaved changes. Leave the page and lose them?",
  });

  // The registry, once.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const loaded = await fetchReferenceDefinitions();
        if (cancelled) return;

        setDefinitions(loaded);
        setGroup(loaded[0]?.group ?? null);
        setActiveKey(loaded[0]?.key ?? null);
      } catch (error) {
        if (!cancelled)
          setLoadError(
            error instanceof Error
              ? error.message
              : "Could not load the reference tables.",
          );
      } finally {
        if (!cancelled) setIsLoadingDefinitions(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  /*
   * The tables the selected one points at.
   *
   * Failure here is deliberately quiet: a lookup that cannot be
   * loaded leaves its key absent from the map, and renderCell falls
   * back to the plain input. A department dropdown that will not open
   * should not stop somebody editing an employee's name, and it must
   * not take the whole page down with a load error either.
   */
  useEffect(() => {
    if (!active) return;

    const wanted = [
      ...new Set(
        active.columns
          .map((column) => lookupFor(column, active.key, definitions)?.table)
          .filter((table): table is string => Boolean(table)),
      ),
    ].filter((table) => !(table in lookupRows));

    if (wanted.length === 0) return;

    let cancelled = false;

    async function load(tables: string[]) {
      const loaded = await Promise.all(
        tables.map(async (table) => {
          try {
            return [table, await fetchReferenceRows(table)] as const;
          } catch {
            return [table, [] as ReferenceRow[]] as const;
          }
        }),
      );

      if (cancelled) return;

      setLookupRows((current) => ({
        ...current,
        ...Object.fromEntries(loaded),
      }));
    }

    void load(wanted);

    return () => {
      cancelled = true;
    };
  }, [active, definitions, lookupRows]);

  // The rows of whichever table is selected.
  useEffect(() => {
    if (!activeKey) return;

    let cancelled = false;

    async function load(key: string) {
      try {
        setIsLoadingRows(true);
        setLoadError(null);
        clearStatus();

        const loaded = await fetchReferenceRows(key);
        if (cancelled) return;

        setRows(loaded);
        setOriginal(structuredClone(loaded));
      } catch (error) {
        if (!cancelled) {
          setRows([]);
          setOriginal([]);
          setLoadError(
            error instanceof Error
              ? error.message
              : "Could not load this table.",
          );
        }
      } finally {
        if (!cancelled) setIsLoadingRows(false);
      }
    }

    void load(activeKey);
    return () => {
      cancelled = true;
    };
  }, [activeKey, clearStatus]);

  function keyOf(row: ReferenceRow): string {
    return String(row[active?.keyColumn ?? "Id"] ?? "");
  }

  function updateCell(
    rowKey: string,
    column: string,
    value: string | number | null,
  ) {
    setRows((current) =>
      current.map((row) =>
        keyOf(row) === rowKey ? { ...row, [column]: value } : row,
      ),
    );
  }

  function addRow() {
    if (!active) return;

    const blank: ReferenceRow = {
      /*
       * createId, not crypto.randomUUID directly. randomUUID is only
       * exposed in a secure context, so on an IIS site served over
       * plain HTTP it is undefined and adding a row threw
       * "crypto.randomUUID is not a function". It works in dev purely
       * because localhost counts as secure. createId falls back to
       * getRandomValues and then to a timestamp.
       */
      [active.keyColumn]: `${NEW_ROW_PREFIX}${createId()}`,
    };

    for (const column of active.columns) blank[column.name] = null;

    setRows((current) => [...current, blank]);
  }

  function removeRow(rowKey: string) {
    setRows((current) => current.filter((row) => keyOf(row) !== rowKey));
  }

  /**
   * Saves row by row rather than as one request. These tables are small
   * and edits are rare, and it means one bad row does not block the
   * others — the failure names the row that caused it.
   */
  async function handleSave() {
    if (!active) return;

    await runSave(async () => {
      const deleted = original.filter(
        (before) => !rows.some((row) => keyOf(row) === keyOf(before)),
      );

      for (const row of deleted) {
        await deleteReferenceRow(active.key, keyOf(row));
      }

      for (const row of rows) {
        const rowKey = keyOf(row);

        const before = original.find((item) => keyOf(item) === rowKey);
        const unchanged =
          before && JSON.stringify(before) === JSON.stringify(row);

        if (unchanged) continue;

        const { [active.keyColumn]: _ignored, ...values } = row;

        await saveReferenceRow(
          active.key,
          isNewRow(rowKey) ? null : rowKey,
          values as ReferenceRow,
        );
      }

      // Re-read, so server defaults and generated ids are what is shown.
      const reloaded = await fetchReferenceRows(active.key);

      setRows(reloaded);
      setOriginal(structuredClone(reloaded));
    });
  }

  function handleRevert() {
    clearStatus();
    setRows(structuredClone(original));
  }

  function renderCell(row: ReferenceRow, column: ReferenceColumn) {
    const rowKey = keyOf(row);
    const value = row[column.name];

    const fieldClass =
      "h-8 w-full min-w-0 rounded border border-[var(--color-rule)] " +
      "bg-white px-2 text-[12px] focus:border-[var(--color-accent)]";

    /*
     * A foreign key: show the referenced table's names, store its id.
     * Checked before `options` because the two are different things -
     * options is a CHECK list where the value is the label.
     *
     * The link is either declared by the backend on the column or
     * worked out from the registry - Employee.DepartmentId can only
     * mean the table whose key column is DepartmentId. See lookupFor.
     *
     * Only when the rows are actually here. An unloaded or failed
     * lookup falls through to the plain input below, which is what
     * the column had before and still lets the id be typed - better
     * than an empty dropdown that cannot be used at all.
     */
    const lookup = active ? lookupFor(column, active.key, definitions) : null;

    if (lookup && lookupRows[lookup.table]) {
      const options = buildLookupOptions(
        lookupRows[lookup.table],
        lookup,
        value,
      );

      return (
        <select
          value={value === null || value === undefined ? "" : String(value)}
          aria-label={column.label}
          aria-invalid={column.required && !value}
          onChange={(event) =>
            updateCell(
              rowKey,
              column.name,
              coerceLookupValue(event.target.value, column.kind),
            )
          }
          className={fieldClass}
        >
          <option value="">—</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }

    /*
     * An integer column whose values are members of a C# enum, shown
     * by name. CaseType and Category on casing equipment are the two:
     * the code switches on them - the shape a joint is drawn as, and
     * how the masterfile importer finds screen and casing equipment -
     * so a number typed by hand that is not a member leaves the
     * equipment drawn as plain pipe and missing from the totals, with
     * no error anywhere.
     *
     * Checked before the text options below, because the value stored
     * is a number while the thing shown is a word.
     */
    const codedChoices = active ? codedOptionsFor(active.key, column) : null;

    if (codedChoices) {
      const choices = codedOptionsWithCurrent(codedChoices, value);

      return (
        <select
          value={value === null || value === undefined ? "" : String(value)}
          aria-label={column.label}
          onChange={(event) =>
            updateCell(
              rowKey,
              column.name,
              coerceLookupValue(event.target.value, column.kind),
            )
          }
          className={fieldClass}
        >
          <option value="">—</option>
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
      );
    }

    /*
     * A fixed set of values: the backend's own CHECK list, or one
     * filled in locally where it does not send one yet. See
     * referenceColumnOptions.ts.
     */
    const fixedOptions = active ? optionsFor(active.key, column) : null;

    if (fixedOptions) {
      /*
       * optionsWithCurrent, not the bare list. A value already on the
       * row but missing from the list would otherwise match no option
       * at all, the browser would show the blank one, and the next
       * save of any other column on this row would write that blank
       * back - clearing a value nobody touched. That matters here:
       * Position is being narrowed to two words without anybody
       * knowing what the existing rows hold.
       */
      const choices = optionsWithCurrent(fixedOptions, value);

      /*
       * A column that holds several values at once - a person who is
       * both the hydrogeologist and the supervisor. The values live
       * comma-separated in the one text column; parseMultiValue and
       * formatMultiValue are the only two places that know that.
       *
       * `size` rather than a one-line box: a multiple <select> an
       * ordinary row high shows one option and scrolls, which gives
       * no hint that more than one can be picked.
       */
      if (active && isMultiValueColumn(active.key, column)) {
        /*
         * A column that holds several values at once - a person who
         * is both the hydrogeologist and the supervisor. The values
         * live comma-separated in the one text column;
         * parseMultiValue and toggleMultiValue are the only two
         * places that know that.
         *
         * Checkboxes rather than a multiple <select>. The select
         * needed ctrl-click, which has no affordance at all - nothing
         * on screen says more than one may be picked, and most people
         * never find out. Boxes say it by being boxes.
         */
        /*
         * multiOptionsWithCurrent, not the `choices` above: that list
         * compares the whole cell against the options, so a cell
         * holding both roles was offered "Hydrogeologist, Supervisor"
         * as a third box of its own. Here each stored value is tested
         * on its own.
         */
        const boxes = multiOptionsWithCurrent(fixedOptions, value);
        const selected = new Set(parseMultiValue(value));
        const offered = boxes.map((box) => box.value);

        return (
          <div
            role="group"
            aria-label={column.label}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 py-0.5"
          >
            {boxes.map((choice) => (
              <label
                key={choice.value}
                className="flex items-center gap-1 whitespace-nowrap text-[12px]"
              >
                <input
                  type="checkbox"
                  checked={selected.has(choice.value)}
                  onChange={(event) =>
                    updateCell(
                      rowKey,
                      column.name,
                      toggleMultiValue(
                        value,
                        choice.value,
                        event.target.checked,
                        offered,
                      ),
                    )
                  }
                  className="h-3.5 w-3.5 accent-[var(--color-accent)]"
                />
                {choice.label}
              </label>
            ))}
          </div>
        );
      }

      return (
        <select
          value={value === null || value === undefined ? "" : String(value)}
          aria-label={column.label}
          onChange={(event) =>
            updateCell(rowKey, column.name, event.target.value || null)
          }
          className={fieldClass}
        >
          <option value="">—</option>
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
      );
    }

    if (column.kind === "Number" || column.kind === "Integer") {
      return (
        <NumericInput
          value={typeof value === "number" ? value : null}
          integerOnly={column.kind === "Integer"}
          aria-label={column.label}
          onChange={(next) => updateCell(rowKey, column.name, next)}
          className={`${fieldClass} tabular text-right`}
        />
      );
    }

    return (
      <input
        type="text"
        value={value === null || value === undefined ? "" : String(value)}
        maxLength={column.maxLength ?? undefined}
        aria-label={column.label}
        aria-invalid={column.required && !value}
        onChange={(event) =>
          updateCell(rowKey, column.name, event.target.value)
        }
        className={fieldClass}
      />
    );
  }

  const canAdd = active !== undefined && active.readOnlyReason === null;

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      <header
        className={`sticky top-0 z-10 border-b bg-[var(--color-sheet)]/95 backdrop-blur print:hidden ${
          isDirty
            ? "border-[var(--color-amber)] shadow-[inset_0_3px_0_0_var(--color-amber)]"
            : "border-[var(--color-rule)]"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold leading-none text-[var(--color-ink)]">
              <LocalizedText messageKey="ui.referenceTables" /></h1>

            <p className="mt-1.5 text-[12px] leading-none text-[var(--color-ink-muted)]">
              {isDirty
                ? "Editing. Changes are not saved until you save them."
                : "Every list and constant the sheets look up."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={!isDirty || status.kind === "saving"}
            >
              {status.kind === "saving" ? t("dynamic.saveProgress") : t("dynamic.saveChanges")}
            </Button>

            <Button
              variant="quiet"
              size="sm"
              onClick={handleRevert}
              disabled={!isDirty || status.kind === "saving"}
            >
              <LocalizedText messageKey="ui.revert" /></Button>
          </div>
        </div>

        <nav className="flex flex-wrap gap-1 px-4 pb-3 sm:px-6">
          {groups.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                if (isDirty) return;
                setGroup(name);
                const first = definitions.find(
                  (definition) => definition.group === name,
                );
                setActiveKey(first?.key ?? null);
              }}
              disabled={isDirty}
              title={isDirty ? "Save or revert first." : undefined}
              className={`rounded-md px-3 py-1.5 text-[12px] font-medium disabled:opacity-45 ${
                group === name
                  ? "bg-[var(--color-accent)] text-white"
                  : "text-[var(--color-ink-muted)] hover:bg-[var(--color-sheet-sunken)]"
              }`}
            >
              {name}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row">
        {/* Which table in this group */}
        <aside className="w-full shrink-0 lg:w-56">
          <div className="overflow-hidden rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
            {inGroup.map((definition) => (
              <button
                key={definition.key}
                type="button"
                onClick={() => {
                  if (isDirty) return;
                  setActiveKey(definition.key);
                }}
                disabled={isDirty && definition.key !== activeKey}
                className={`block w-full border-b border-[var(--color-rule)] px-3 py-2 text-left text-[12px] last:border-b-0 disabled:opacity-45 ${
                  definition.key === activeKey
                    ? "bg-[var(--color-accent-soft)] font-semibold text-[var(--color-ink)]"
                    : "text-[var(--color-ink-muted)] hover:bg-[var(--color-sheet-sunken)]"
                }`}
              >
                {definition.title}
              </button>
            ))}
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {isLoadingDefinitions && (
            <StatusBanner tone="info"><LocalizedText messageKey="ui.loadingReferenceTables" /></StatusBanner>
          )}

          {loadError && <StatusBanner tone="error">{loadError}</StatusBanner>}

          {/*
            No definitions at all means the API found none of the
            registry's tables in this database, which is what a pending
            migration looks like.
          */}
          {!isLoadingDefinitions && !loadError && definitions.length === 0 && (
            <StatusBanner tone="warning">
              <LocalizedText messageKey="ui.noReferenceTablesAreAvailableTheDatabase" /></StatusBanner>
          )}

          {status.kind === "saved" && (
            <StatusBanner tone="success">{status.message}</StatusBanner>
          )}

          {status.kind === "error" && (
            <StatusBanner
              tone="error"
              action={{ label: t("dynamic.referenceTryAgain"), onClick: () => void handleSave() }}
            >
              {status.message}
            </StatusBanner>
          )}

          {active && (
            <section className="overflow-hidden rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
              <div className="border-t-2 border-[var(--color-ink)]" />

              <header className="flex flex-wrap items-baseline justify-between gap-3 px-4 pb-2 pt-3">
                <div className="min-w-0">
                  <h2 className="text-[13px] font-semibold text-[var(--color-ink)]">
                    {active.title}
                  </h2>

                  <p className="mt-0.5 text-[11px] text-[var(--color-ink-faint)]">
                    dbo.{active.table}
                    {!active.allowDelete &&
                      " · rows are referenced elsewhere, so they can be edited but not removed"}
                  </p>
                </div>

                {canAdd && (
                  <Button size="sm" variant="secondary" onClick={addRow}>
                    <LocalizedText messageKey="ui.addRow" /></Button>
                )}
              </header>

              {active.readOnlyReason && (
                <p className="border-t border-[var(--color-rule)] bg-[var(--color-sheet-sunken)] px-4 py-2 text-[11px] text-[var(--color-ink-muted)]">
                  {active.readOnlyReason}
                </p>
              )}

              <div className="scroll-x border-t border-[var(--color-rule)]">
                {isLoadingRows ? (
                  <p className="px-4 py-8 text-center text-[12px] text-[var(--color-ink-faint)]">
                    <LocalizedText messageKey="ui.loading2" /></p>
                ) : rows.length === 0 ? (
                  <EmptyState title={t("ui.noRowsYet")}>
                    {canAdd
                      ? "Choose Add row to create the first one."
                      : "This table is empty."}
                  </EmptyState>
                ) : (
                  <table className="w-full border-collapse text-[12px]">
                    <thead>
                      <tr className="border-b border-[var(--color-rule)]">
                        {active.columns.map((column) => (
                          <th
                            key={column.name}
                            className="px-3 py-1.5 text-left font-medium text-[var(--color-ink-muted)]"
                          >
                            {column.label}
                            {column.required && (
                              <span className="text-[var(--color-danger)]">
                                {" *"}
                              </span>
                            )}
                          </th>
                        ))}

                        {active.allowDelete && <th className="w-16" />}
                      </tr>
                    </thead>

                    <tbody>
                      {rows.map((row) => {
                        const rowKey = keyOf(row);

                        return (
                          <tr
                            key={rowKey}
                            className="border-b border-[var(--color-rule)] last:border-b-0"
                          >
                            {active.columns.map((column) => (
                              <td
                                key={column.name}
                                className="px-3 py-1.5 align-top"
                              >
                                {renderCell(row, column)}
                              </td>
                            ))}

                            {active.allowDelete && (
                              <td className="px-3 py-1.5 text-right align-top">
                                <button
                                  type="button"
                                  onClick={() => removeRow(rowKey)}
                                  className="rounded px-1.5 py-1 text-[11px] font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)]"
                                >
                                  <LocalizedText messageKey="ui.remove" /></button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
