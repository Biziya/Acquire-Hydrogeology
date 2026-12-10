import { useEffect, useMemo, useState } from "react";

import {
  deleteReferenceRow,
  fetchReferenceDefinitions,
  fetchReferenceRows,
  saveReferenceRow,
} from "../api";

import { useSaveStatus } from "#shared/hooks/useSaveStatus.ts";
import { useUnsavedChanges } from "#shared/hooks/useUnsavedChanges.ts";

import { createId } from "#shared/utils/createId.ts";
import { lookupFor } from "../referenceLookup.ts";
import { isNewRow, keyOfRow, NEW_ROW_PREFIX } from "../referenceRows.ts";

import type { ReferenceRow, ReferenceTableDefinition } from "../types";

/**
 * The reference table editor's state: the registry, the selected table,
 * its rows against what was loaded, the lookup rows its dropdowns need,
 * and the edits and save that move between them.
 */
export function useReferenceTableEditor() {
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
    return keyOfRow(row, active?.keyColumn);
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

  return {
    definitions,
    group,
    setGroup,
    activeKey,
    setActiveKey,
    rows,
    lookupRows,
    isLoadingDefinitions,
    isLoadingRows,
    loadError,
    status,
    groups,
    inGroup,
    active,
    isDirty,
    keyOf,
    updateCell,
    addRow,
    removeRow,
    handleSave,
    handleRevert,
  };
}
