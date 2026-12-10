import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  deleteCaliperLog,
  fetchCaliperLog,
  updateCaliperLog,
} from "../api/caliper.api";

import {
  fromCaliperLogModel,
  toCaliperLogModel,
} from "../mappers/mapCaliperLog";

import {
  buildCaliperRows,
  calculateSummary,
  createCaliperRowId,
  recalculateRows,
} from "../utils/caliperCalculations";

import { findWellValue, parseLas } from "../utils/lasParser";

import type {
  CaliperImportMeta,
  CaliperParameters,
  CaliperRow,
} from "../types/caliper.types";

export type EditableCaliperField = "depth" | "caliper";

const EMPTY_PARAMETERS: CaliperParameters = {
  bitDiameterMm: null,
  finalDepthM: null,
  casingVolumeL: null,
};

export function useCaliper(
  holeDefaults: Partial<CaliperParameters> = {},
  drillHoleId?: string | null,
) {
  const [rows, setRows] = useState<CaliperRow[]>([]);
  const [importedRows, setImportedRows] = useState<CaliperRow[]>([]);
  const [meta, setMeta] = useState<CaliperImportMeta | null>(null);
  const [parameters, setParameters] =
    useState<CaliperParameters>(EMPTY_PARAMETERS);

  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** The stored log's id. Blank until the hole has been saved once. */
  const [logId, setLogId] = useState("");
  const [importedDate, setImportedDate] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  /*
   * What the server last confirmed, for the dirty check. Kept separate
   * from `importedRows`, which is what "Reset to imported" restores:
   * after a save those two diverge, because the saved state includes
   * the edits while the imported state is still the raw LAS.
   */
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);

  const snapshotOf = useCallback(
    (
      currentRows: CaliperRow[],
      currentParameters: CaliperParameters,
    ): string =>
      JSON.stringify({
        rows: currentRows.map((row) => [
          row.id,
          row.depth,
          row.caliper,
          row.isFilled,
          row.isEdited,
          row.isSeed,
        ]),
        parameters: currentParameters,
      }),
    [],
  );

  // Kept in a ref so importFile stays stable while still seeing fresh defaults.
  const holeDefaultsRef = useRef(holeDefaults);
  holeDefaultsRef.current = holeDefaults;

  /*
   * The hole whose data is currently in state. When the page moves from
   * one hole to another, the previous hole's rows, meta and log id must
   * go: otherwise a hole with no stored log shows them, reads as dirty,
   * and a save writes them under the new hole. Going from no hole to a
   * hole keeps state, so a LAS imported before choosing a hole survives.
   */
  const loadedHoleIdRef = useRef<string | null>(null);

  // Loads whatever is stored for the hole. A 404 is "nothing imported
  // yet", not a failure, so the API helper returns null for it.
  useEffect(() => {
    if (!drillHoleId) return;

    const previousHoleId = loadedHoleIdRef.current;
    loadedHoleIdRef.current = drillHoleId;

    if (previousHoleId && previousHoleId !== drillHoleId) {
      setLogId("");
      setRows([]);
      setImportedRows([]);
      setMeta(null);
      setParameters(EMPTY_PARAMETERS);
      setImportedDate(null);
      setSavedSnapshot(null);
    }

    let isCancelled = false;

    async function load() {
      try {
        setIsLoading(true);
        setError(null);

        const stored = await fetchCaliperLog(drillHoleId as string);
        if (isCancelled) return;

        if (!stored) {
          setSavedSnapshot(null);
          return;
        }

        const state = fromCaliperLogModel(stored);

        setLogId(state.logId);
        setRows(state.rows);
        setImportedRows(state.importedRows);
        setMeta(state.meta);
        setParameters(state.parameters);
        setImportedDate(state.importedDate);
        setSavedSnapshot(snapshotOf(state.rows, state.parameters));
      } catch (caughtError) {
        if (isCancelled) return;

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Could not load the saved caliper log for this hole.",
        );
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    void load();

    return () => {
      isCancelled = true;
    };
  }, [drillHoleId, snapshotOf]);

  const importFile = useCallback(async (file: File) => {
    try {
      setIsImporting(true);
      setError(null);

      const text = await file.text();
      const las = parseLas(text);

      if (las.rows.length === 0) {
        throw new Error(
          "No data section found in the LAS file. Check that the file contains a ~A section.",
        );
      }

      const { rows: parsedRows, caliperCurveName, filledCount } =
        buildCaliperRows(las);

      if (parsedRows.length === 0) {
        throw new Error(
          "No caliper curve found in the LAS file. A curve named CAL is required.",
        );
      }

      const defaults = holeDefaultsRef.current;

      const lasBitSize = Number(findWellValue(las, "BS"));

      const deepestDepth = parsedRows.reduce(
        (maximum, row) => Math.max(maximum, row.depth ?? 0),
        0,
      );

      setRows(parsedRows);
      setImportedRows(structuredClone(parsedRows));

      setParameters({
        bitDiameterMm:
          defaults.bitDiameterMm ??
          (Number.isFinite(lasBitSize) && lasBitSize > 0 ? lasBitSize : null),
        finalDepthM: defaults.finalDepthM ?? (deepestDepth > 0 ? deepestDepth : null),
        casingVolumeL: defaults.casingVolumeL ?? null,
      });

      setMeta({
        fileName: file.name,
        wellName: findWellValue(las, "WELL"),
        company: findWellValue(las, "COMP"),
        field: findWellValue(las, "FLD"),
        date: findWellValue(las, "DATE"),
        startDepth: findWellValue(las, "STRT"),
        stopDepth: findWellValue(las, "STOP"),
        step: findWellValue(las, "STEP"),
        bitSize: findWellValue(las, "BS"),
        caliperCurve: caliperCurveName,
        rowCount: parsedRows.length,
        filledCount,
      });
    } catch (caughtError) {
      setRows([]);
      setImportedRows([]);
      setMeta(null);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to read the LAS file.",
      );
    } finally {
      setIsImporting(false);
    }
  }, []);

  const updateCell = useCallback(
    (rowId: string, field: EditableCaliperField, value: number | null) => {
      setRows((current) =>
        recalculateRows(
          current.map((row) =>
            row.id === rowId
              ? {
                  ...row,
                  [field]: value,
                  isFilled: field === "caliper" ? false : row.isFilled,
                  isEdited: true,
                }
              : row,
          ),
        ),
      );
    },
    [],
  );

  const addRow = useCallback((afterRowId?: string) => {
    setRows((current) => {
      const index = afterRowId
        ? current.findIndex((row) => row.id === afterRowId)
        : current.length - 1;

      const previousRow = current[index];

      const newRow: CaliperRow = {
        id: createCaliperRowId(),
        depth: previousRow?.depth ?? null,
        caliper: previousRow?.caliper ?? null,
        stepVolume: null,
        cumulativeVolume: null,
        isFilled: false,
        isSeed: false,
        isEdited: true,
      };

      const next = [...current];
      next.splice(index + 1, 0, newRow);

      return recalculateRows(next);
    });
  }, []);

  const removeRow = useCallback((rowId: string) => {
    setRows((current) =>
      recalculateRows(current.filter((row) => row.id !== rowId)),
    );
  }, []);

  const resetRows = useCallback(() => {
    setRows(structuredClone(importedRows));
  }, [importedRows]);

  const clearImport = useCallback(() => {
    setRows([]);
    setImportedRows([]);
    setMeta(null);
    setParameters(EMPTY_PARAMETERS);
    setError(null);

    // Only the editor is cleared. The stored log is left alone until
    // the next save, or until deleteSavedLog is called explicitly -
    // clearing the screen should not delete the hole's data.
  }, []);

  const updateParameter = useCallback(
    (field: keyof CaliperParameters, value: number | null) => {
      setParameters((current) => ({
        ...current,
        [field]: value,
      }));
    },
    [],
  );

  /**
   * Saves the log for the hole. Rejects rather than swallowing, so the
   * page's save-status wrapper can report what happened.
   */
  const saveCaliperLog = useCallback(async () => {
    if (!drillHoleId) {
      throw new Error("Pick a drillhole before saving the caliper log.");
    }

    try {
      setIsSaving(true);
      setError(null);

      // Match the database's nonnegative-depth and unique-depth rules before
      // making a request. This also covers rows manually added or edited.
      const seenDepths = new Set<number>();
      for (const row of rows) {
        if (row.depth === null) continue;
        if (!Number.isFinite(row.depth) || row.depth < 0) {
          throw new Error(`Invalid caliper depth: ${row.depth}. Depth must be non-negative.`);
        }
        const depthKey = Math.round((row.depth + Number.EPSILON) * 1000);
        if (seenDepths.has(depthKey)) {
          throw new Error(`Duplicate caliper depth: ${row.depth} m. Each reading depth must be unique to 0.001 m.`);
        }
        seenDepths.add(depthKey);
      }

      const payload = toCaliperLogModel({
        drillHoleId,
        logId,
        rows,
        importedRows,
        meta,
        parameters,
        importedDate: importedDate ?? new Date().toISOString(),
      });

      // The server echoes back what it stored, including the id it
      // generated on a first save, so its copy is adopted rather than
      // the local draft.
      const saved = await updateCaliperLog(payload);
      const state = fromCaliperLogModel(saved);

      setLogId(state.logId);
      setRows(state.rows);
      setImportedRows(state.importedRows);
      setMeta(state.meta);
      setParameters(state.parameters);
      setImportedDate(state.importedDate);
      setSavedSnapshot(snapshotOf(state.rows, state.parameters));

      return saved;
    } finally {
      setIsSaving(false);
    }
  }, [
    drillHoleId,
    logId,
    rows,
    importedRows,
    meta,
    parameters,
    importedDate,
    snapshotOf,
  ]);

  /** Clears the stored log so a different LAS can replace it outright. */
  const deleteSavedLog = useCallback(async () => {
    if (!drillHoleId || !logId) return;

    await deleteCaliperLog(drillHoleId);

    setLogId("");
    setSavedSnapshot(null);
  }, [drillHoleId, logId]);

  const summary = useMemo(
    () => calculateSummary(rows, parameters),
    [rows, parameters],
  );

  /*
   * True when the table differs from what the server last confirmed.
   * An unsaved import counts: there is nothing stored to compare it
   * against, so the whole import is at risk.
   */
  const hasUnsavedChanges = useMemo(() => {
    if (rows.length === 0) return false;
    if (savedSnapshot === null) return true;

    return snapshotOf(rows, parameters) !== savedSnapshot;
  }, [rows, parameters, savedSnapshot, snapshotOf]);

  const editedCount = useMemo(
    () => rows.filter((row) => row.isEdited).length,
    [rows],
  );

  const hasChanges = useMemo(() => {
    if (rows.length !== importedRows.length) {
      return true;
    }

    return editedCount > 0;
  }, [rows.length, importedRows.length, editedCount]);

  return {
    rows,
    meta,
    parameters,
    summary,

    isImporting,
    isLoading,
    isSaving,
    error,

    /** Differs from the LAS import, which is what Reset restores. */
    hasChanges,
    /** Differs from what the server last confirmed. */
    hasUnsavedChanges,
    /** True once the hole has a stored log. */
    isSaved: savedSnapshot !== null,

    editedCount,

    importFile,
    updateCell,
    addRow,
    removeRow,
    resetRows,
    clearImport,
    updateParameter,

    saveCaliperLog,
    deleteSavedLog,
  };
}
