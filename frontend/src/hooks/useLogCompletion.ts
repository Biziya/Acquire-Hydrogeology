import { useCallback, useEffect, useMemo, useState } from "react";

import {
  fetchLogCompletion,
  updateLogCompletion,
} from "../api/logCompletion.api";

import { createId } from "../components/helper/createId";
import { deriveEntries, deriveRods } from "../utils/completionCalculations";
import { logCompletionBounds } from "../utils/logCompletionBounds";

import type {
  LogCompletionEntry,
  LogCompletionModel,
  LogCompletionRod,
} from "../types/logCompletion.types";

function createEmptyLog(drillHoleId: string): LogCompletionModel {
  return {
    id: "",
    drillHoleId,
    startDateTime: null,
    endDateTime: null,
    rods: [],
    entries: [],
  };
}

/**
 * A new row of the phase log, carried on from the row above it.
 *
 * `startedAt` is the previous row's start time. Phases run back to back
 * - a row ends when the next one begins - so a new row almost always
 * starts at or just after the one above, and retyping the date each
 * time is both tedious and a chance to fat-finger a day.
 *
 * `startsAtDepth` is the previous row's TOP depth, which becomes this
 * row's BOTTOM depth. The two are the same measurement seen from either
 * side: filling raises the column, so where the last pour finished is
 * exactly where the next one starts. Leaving it blank made the user
 * copy a number that was already on the screen directly above.
 *
 * Both are defaults to adjust, not values to trust - the validation
 * still applies in full.
 */
function createEntry(
  logCompletionId: string,
  sequence: number,
  startedAt: string | null = null,
  startsAtDepth: number | null = null,
): LogCompletionEntry {
  return {
    id: createId(),
    logCompletionId,
    sequence,
    fromDateTime: startedAt,
    depthBottom: startsAtDepth,
    depthTop: null,
    phaseId: null,
    bags: null,
    weightKg: null,
    comment: "",
  };
}

/** Rods on this sheet are a standard 6 m unless someone edits the length. */
const DEFAULT_ROD_LENGTH = 6;

function createRod(logCompletionId: string, sequence: number): LogCompletionRod {
  return {
    id: createId(),
    logCompletionId,
    sequence,
    length: DEFAULT_ROD_LENGTH,
  };
}

export function useLogCompletion(drillHoleId: string | undefined) {
  const [log, setLog] = useState<LogCompletionModel | null>(null);
  const [editableLog, setEditableLog] = useState<LogCompletionModel | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isMissing, setIsMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLog = useCallback(async (holeId: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const data = await fetchLogCompletion(holeId);

      setLog(data ? structuredClone(data) : null);
      setEditableLog(data ? structuredClone(data) : null);
      setIsMissing(data === null);
      setIsEditing(false);

      return data;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to load the completion log.",
      );

      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!drillHoleId) {
      setLog(null);
      setEditableLog(null);
      setIsMissing(false);

      return;
    }

    void loadLog(drillHoleId);
  }, [drillHoleId, loadLog]);

  const activeLog = isEditing ? editableLog : log;

  const entries = useMemo(() => activeLog?.entries ?? [], [activeLog]);
  const rods = useMemo(() => activeLog?.rods ?? [], [activeLog]);

  // Derived on every render rather than stored: an entry ends when the next
  // begins, so inserting or reordering a row changes its neighbour's duration.
  const derivedEntries = useMemo(() => deriveEntries(entries), [entries]);
  const derivedRods = useMemo(() => deriveRods(rods), [rods]);

  const totalRodLength = useMemo(
    () => derivedRods[derivedRods.length - 1]?.totalLength ?? 0,
    [derivedRods],
  );

  function startEditing() {
    if (!log) {
      return;
    }

    setEditableLog(structuredClone(log));
    setIsEditing(true);
    setError(null);
  }

  function startNewLog() {
    if (!drillHoleId) {
      return;
    }

    const blank = createEmptyLog(drillHoleId);

    setEditableLog(blank);
    setIsEditing(true);
    setIsMissing(false);
    setError(null);
  }

  function cancelEditing() {
    setEditableLog(log ? structuredClone(log) : null);
    setIsEditing(false);
    setIsMissing(log === null);
    setError(null);
  }

  async function saveEditing(): Promise<LogCompletionModel | null> {
    if (!editableLog) {
      return null;
    }

    try {
      setIsSaving(true);
      setError(null);

      // Adopt the server's copy: it assigns ids to new rows and renumbers
      // their sequence to match the order they were sent in.
      const bounds = logCompletionBounds(deriveEntries(editableLog.entries));
      const saved = await updateLogCompletion({ ...editableLog, ...bounds });

      setLog(structuredClone(saved));
      setEditableLog(structuredClone(saved));
      setIsEditing(false);
      setIsMissing(false);

      return saved;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to save the completion log.",
      );

      throw caughtError;
    } finally {
      setIsSaving(false);
    }
  }

  function updateStartDateTime(value: string | null) {
    setEditableLog((current) =>
      current ? { ...current, startDateTime: value } : current,
    );
  }

  function updateEndDateTime(value: string | null) {
    setEditableLog((current) =>
      current ? { ...current, endDateTime: value } : current,
    );
  }

  // --- entries -------------------------------------------------------------

  function updateEntry<K extends keyof LogCompletionEntry>(
    id: string,
    field: K,
    value: LogCompletionEntry[K],
  ) {
    setEditableLog((current) =>
      current
        ? {
            ...current,
            entries: current.entries.map((entry) =>
              entry.id === id ? { ...entry, [field]: value } : entry,
            ),
          }
        : current,
    );
  }

  function addEntry() {
    setEditableLog((current) => {
      if (!current) {
        return current;
      }

      // The row above, which is the one the new row follows on from.
      const previousEntry = current.entries[current.entries.length - 1];

      return {
        ...current,
        entries: [
          ...current.entries,
          createEntry(
            current.id,
            current.entries.length + 1,
            previousEntry?.fromDateTime ?? null,
            previousEntry?.depthTop ?? null,
          ),
        ],
      };
    });
  }

  function removeEntry(id: string) {
    setEditableLog((current) =>
      current
        ? {
            ...current,
            entries: current.entries.filter((entry) => entry.id !== id),
          }
        : current,
    );
  }

  function moveEntry(id: string, direction: -1 | 1) {
    setEditableLog((current) => {
      if (!current) {
        return current;
      }

      const index = current.entries.findIndex((entry) => entry.id === id);
      const target = index + direction;

      if (index === -1 || target < 0 || target >= current.entries.length) {
        return current;
      }

      // Reordering is a real edit here, not cosmetic: a row's end time is the
      // next row's start, so moving one changes two durations.
      const next = [...current.entries];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);

      return { ...current, entries: next };
    });
  }

  // --- rods ----------------------------------------------------------------

  function updateRodLength(id: string, length: number) {
    setEditableLog((current) =>
      current
        ? {
            ...current,
            rods: current.rods.map((rod) =>
              rod.id === id ? { ...rod, length } : rod,
            ),
          }
        : current,
    );
  }

  function addRod() {
    setEditableLog((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        rods: [...current.rods, createRod(current.id, current.rods.length + 1)],
      };
    });
  }

  function removeRod(id: string) {
    setEditableLog((current) =>
      current
        ? { ...current, rods: current.rods.filter((rod) => rod.id !== id) }
        : current,
    );
  }

  return {
    log,
    activeLog,

    entries,
    rods,
    derivedEntries,
    derivedRods,
    totalRodLength,

    isEditing,
    isLoading,
    isSaving,
    isMissing,
    error,

    reload: loadLog,
    startEditing,
    startNewLog,
    cancelEditing,
    saveEditing,

    updateStartDateTime,
    updateEndDateTime,

    updateEntry,
    addEntry,
    removeEntry,
    moveEntry,

    updateRodLength,
    addRod,
    removeRod,
  };
}
