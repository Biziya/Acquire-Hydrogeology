import { useCallback, useEffect, useState } from "react";

import {
  fetchCompletionInstruction,
  updateCompletionInstruction,
} from "../api/completionInstruction.api";

import type {
  CompletionInstructionModel,
  FillingMaterial,
} from "../types/completionInstruction.types";
import { createId } from "../components/helper/createId";

export function useCompletionInstruction(
  drillHoleId: string | null | undefined,
) {
  const [completionInstruction, setCompletionInstruction] =
    useState<CompletionInstructionModel | null>(null);

  const [editableCompletionInstruction, setEditableCompletionInstruction] =
    useState<CompletionInstructionModel | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const loadCompletionInstruction = useCallback(
    async (
      selectedDrillHoleId: string,
    ): Promise<CompletionInstructionModel | null> => {
      try {
        setIsLoading(true);
        setError(null);
        setIsEditing(true);

        const data = await fetchCompletionInstruction(selectedDrillHoleId);

        setCompletionInstruction(data ? structuredClone(data) : null);
        setEditableCompletionInstruction(data ? structuredClone(data) : null);

        return data;
      } catch (caughtError) {
        setCompletionInstruction(null);
        setEditableCompletionInstruction(null);
        setIsEditing(true);

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Failed to load completion instruction.",
        );

        throw caughtError;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!drillHoleId) {
      setCompletionInstruction(null);
      setEditableCompletionInstruction(null);
      setIsEditing(false);
      setError(null);

      return;
    }

    void loadCompletionInstruction(drillHoleId).catch(() => {
      // The error is already stored in the hook.
    });
  }, [drillHoleId, loadCompletionInstruction]);

  function startEditing() {
    if (!completionInstruction) {
      return;
    }

    setEditableCompletionInstruction(structuredClone(completionInstruction));

    setIsEditing(true);
    setError(null);
  }

  /**
   * Starts a blank instruction for a hole that has none.
   *
   * The API returns 404 in that case, which the page otherwise treats as a
   * dead end - so a hole with no completion instruction could never get one.
   * `tubingBottomDepth` is seeded from the tubing instruction because the two
   * sheets describe the same string and must agree.
   */
  function startNewCompletionInstruction(
    tubingBottomDepth: number | null = null,
  ) {
    if (!drillHoleId) {
      return;
    }

    const blank: CompletionInstructionModel = {
      id: "",
      drillHoleId,
      groundLevelDepth: 0,
      tubingBottomDepth,
      fillingMaterials: [],
    };

    setEditableCompletionInstruction(blank);
    setIsEditing(true);
    setError(null);
  }

  function cancelEditing() {
    setEditableCompletionInstruction(
      completionInstruction ? structuredClone(completionInstruction) : null,
    );

    /*
     * Editing deliberately stays on, for the same reason it does after
     * a save: this page has no Edit button, it *is* the editor.
     *
     * Dropping out of edit mode made `activeCompletionInstruction` fall
     * back to the saved copy while Add material, and every other edit,
     * went on changing the editable copy that was no longer being
     * rendered. Adding a material after a Revert looked like it did
     * nothing at all.
     */
    setError(null);
  }

  function updateField<K extends keyof CompletionInstructionModel>(
    field: K,
    value: CompletionInstructionModel[K],
  ) {
    setEditableCompletionInstruction((current) =>
      current
        ? {
            ...current,
            [field]: value,
          }
        : current,
    );
  }

  function setFillingMaterials(fillingMaterials: FillingMaterial[]) {
    setEditableCompletionInstruction((current) =>
      current
        ? {
            ...current,
            fillingMaterials: structuredClone(fillingMaterials),
          }
        : current,
    );
  }

  function addFillingMaterial() {
    setEditableCompletionInstruction((current) => {
      if (!current) {
        return current;
      }

      const newMaterial: FillingMaterial = {
        id: createId(),
        materialType: "gravel",
        fromDepth: null,
        toDepth: null,
        nameMn: "",
        nameEn: "",
      };

      return {
        ...current,
        fillingMaterials: [...current.fillingMaterials, newMaterial],
      };
    });
  }

  function updateFillingMaterial(
    materialId: string,
    patch: Partial<FillingMaterial>,
  ) {
    setEditableCompletionInstruction((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        fillingMaterials: current.fillingMaterials.map((material) =>
          material.id === materialId
            ? {
                ...material,
                ...patch,
              }
            : material,
        ),
      };
    });
  }

  function removeFillingMaterial(materialId: string) {
    setEditableCompletionInstruction((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        fillingMaterials: current.fillingMaterials.filter(
          (material) => material.id !== materialId,
        ),
      };
    });
  }

  async function saveEditing(): Promise<CompletionInstructionModel | null> {
    if (!drillHoleId || !editableCompletionInstruction) {
      return null;
    }

    try {
      setIsSaving(true);
      setError(null);

      // Adopt the server's copy: it assigns ids to new filling materials.
      const savedInstruction = await updateCompletionInstruction(
        editableCompletionInstruction,
      );

      setCompletionInstruction(structuredClone(savedInstruction));

      setEditableCompletionInstruction(structuredClone(savedInstruction));

      /*
       * Editing deliberately stays on. This page has no Edit button —
       * it is an editor — and dropping out of edit mode after a save
       * switched the view to the saved copy while further keystrokes
       * went on updating the hidden editable copy. Changes made after
       * the first save were invisible until the page was reloaded
       * (TC-COM-317).
       */

      return savedInstruction;
    } catch (caughtError) {
      /*
       * Deliberately not stored in `error`. That field drives the
       * page-level "Unable to load Completion Instruction" panel, so a
       * failed save used to replace the editor and the unsaved work
       * with it, leaving Back to General Info as the only way out
       * (TC-COM-406). The caller reports it beside the Save button
       * instead, and the edits stay on screen to be retried.
       */
      throw caughtError instanceof Error
        ? caughtError
        : new Error("Could not save the completion instruction.");
    } finally {
      setIsSaving(false);
    }
  }

  const activeCompletionInstruction: CompletionInstructionModel | null =
    isEditing ? editableCompletionInstruction : completionInstruction;

  /** Whether the editor differs from the server's last confirmed copy. */
  const hasUnsavedChanges =
    JSON.stringify(editableCompletionInstruction) !==
    JSON.stringify(completionInstruction);

  return {
    hasUnsavedChanges,
    completionInstruction,
    editableCompletionInstruction,
    activeCompletionInstruction,

    isEditing,
    isLoading,
    isSaving,
    error,

    loadCompletionInstruction,

    startEditing,
    cancelEditing,
    saveEditing,
    startNewCompletionInstruction,

    updateField,

    setFillingMaterials,
    addFillingMaterial,
    updateFillingMaterial,
    removeFillingMaterial,
  };
}
