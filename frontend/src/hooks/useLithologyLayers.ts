import { useCallback, useEffect, useMemo, useState } from "react";

import {
  fetchLithologyLayers,
  updateLithologyLayers,
} from "../api/lithologyLayer.api";

import type { LithologyLayer } from "../types/lithology.types";

/**
 * The lithological log for one hole.
 *
 * The load state is tracked explicitly here because saving replaces the
 * whole log on the server. That is fine when the editor holds the real
 * log, and catastrophic when it does not: after a failed load the
 * layers were reset to `[]` while Save stayed enabled, so one click
 * sent an empty list and deleted every saved layer of the hole
 * (TC-DRIL-408, TC-REAM-408).
 *
 * `hasLoaded` is the guard. Save refuses to run until a load has
 * actually succeeded, so an empty editor can only ever mean "this hole
 * has no layers", never "we could not find out".
 */

type LoadState = "idle" | "loading" | "loaded" | "failed";

export function useLithologyLayers(drillHoleId: string | null | undefined) {
  const [layers, setLayers] = useState<LithologyLayer[]>([]);
  const [originalLayers, setOriginalLayers] = useState<LithologyLayer[]>([]);

  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!drillHoleId) {
      setLayers([]);
      setOriginalLayers([]);
      setLoadState("idle");
      return;
    }

    let isCancelled = false;
    const selectedDrillHoleId = drillHoleId;

    async function load() {
      try {
        setLoadState("loading");
        setError(null);

        const data = await fetchLithologyLayers(selectedDrillHoleId);
        if (isCancelled) return;

        setLayers(data);
        setOriginalLayers(structuredClone(data));
        setLoadState("loaded");
      } catch (caughtError) {
        if (isCancelled) return;

        // The editor is emptied so nothing stale is shown, but
        // `loadState` stays "failed", which is what blocks the save.
        setLayers([]);
        setOriginalLayers([]);
        setLoadState("failed");

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Could not load the lithology layers for this hole.",
        );
      }
    }

    void load();

    return () => {
      isCancelled = true;
    };
  }, [drillHoleId, reloadToken]);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  const cancelChanges = useCallback(() => {
    setLayers(structuredClone(originalLayers));
    setError(null);
  }, [originalLayers]);

  /**
   * True when the editor differs from what the server last confirmed.
   * Compared by value: the editor replaces layer objects on every
   * keystroke, so identity would always say dirty.
   */
  const isDirty = useMemo(
    () => JSON.stringify(layers) !== JSON.stringify(originalLayers),
    [layers, originalLayers],
  );

  const canSave = loadState === "loaded";

  async function saveChanges() {
    if (!drillHoleId) return;

    if (!canSave) {
      throw new Error(
        "The saved layers could not be loaded, so saving now would delete them. " +
          "Reload the layers first.",
      );
    }

    try {
      setIsSaving(true);
      setError(null);

      // The server assigns ids to newly added layers and echoes the
      // stored set back, so adopt its copy rather than the local draft.
      const savedLayers = await updateLithologyLayers(drillHoleId, layers);

      setLayers(savedLayers);
      setOriginalLayers(structuredClone(savedLayers));
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : "Could not save the lithology layers.";

      setError(message);

      // Re-thrown so the caller's save-status wrapper can report it.
      // The local layers are deliberately left untouched so the edits
      // survive a failed save and can be retried (TC-DRIL-406).
      throw caughtError instanceof Error ? caughtError : new Error(message);
    } finally {
      setIsSaving(false);
    }
  }

  return {
    lithologyLayers: layers,
    setLithologyLayers: setLayers,

    isLithologyLoading: loadState === "loading",
    isLithologySaving: isSaving,
    lithologyError: error,

    /** False after a failed load: saving would wipe the stored log. */
    canSaveLithology: canSave,
    hasUnsavedLithologyChanges: isDirty,

    reloadLithologyLayers: reload,
    cancelLithologyChanges: cancelChanges,
    saveLithologyChanges: saveChanges,
  };
}
