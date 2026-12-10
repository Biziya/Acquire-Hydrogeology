import { useEffect, useState } from "react";

import { fetchGeneralInfo, saveGeneralInfo } from "../api/generalInfo.api";

import type { GeneralInfo } from "../types/generalInfo.types";
import { withBlanksAsNull } from "../utils/savePayload";

/**
 * Builds an empty sheet so a hole with nothing recorded yet is still editable.
 * The API returns 404 in that case; treating it as an error left the page with
 * no way to create the first sheet.
 */
export function createEmptyGeneralInfo(
  drillHoleId: string,
  projectId: string,
): GeneralInfo {
  return {
    id: "",
    projectId,
    drillHoleId,
  };
}

export function useGeneralInfo(initialGeneralInfo: GeneralInfo | null = null) {
  const [generalInfo, setGeneralInfo] = useState<GeneralInfo | null>(() =>
    initialGeneralInfo ? structuredClone(initialGeneralInfo) : null,
  );

  const [editableGeneralInfo, setEditableGeneralInfo] =
    useState<GeneralInfo | null>(() =>
      initialGeneralInfo ? structuredClone(initialGeneralInfo) : null,
    );

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialGeneralInfo) {
      return;
    }

    setGeneralInfo(structuredClone(initialGeneralInfo));
    setEditableGeneralInfo(structuredClone(initialGeneralInfo));
    setIsEditing(false);
  }, [initialGeneralInfo]);

  async function loadGeneralInfo(
    drillHoleId: string,
    projectId: string,
  ): Promise<GeneralInfo> {
    try {
      setIsLoading(true);
      setError(null);

      const data =
        (await fetchGeneralInfo(drillHoleId)) ??
        createEmptyGeneralInfo(drillHoleId, projectId);

      setGeneralInfo(structuredClone(data));
      setEditableGeneralInfo(structuredClone(data));
      setIsEditing(false);

      return data;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to load general info.",
      );

      throw caughtError;
    } finally {
      setIsLoading(false);
    }
  }

  function startEditing() {
    if (!generalInfo) {
      return;
    }

    setEditableGeneralInfo(structuredClone(generalInfo));
    setIsEditing(true);
    setError(null);
  }

  function cancelEditing() {
    setEditableGeneralInfo(generalInfo ? structuredClone(generalInfo) : null);
    setIsEditing(false);
    setError(null);
  }

  async function saveEditing(): Promise<GeneralInfo | null> {
    if (!editableGeneralInfo) {
      return null;
    }

    try {
      setIsSaving(true);
      setError(null);

      // Trust the server's copy rather than the local draft: it fills in the
      // generated id on first save and normalises the stored values.
      const savedData = await saveGeneralInfo(
        withBlanksAsNull(editableGeneralInfo),
      );

      setGeneralInfo(structuredClone(savedData));
      setEditableGeneralInfo(structuredClone(savedData));
      setIsEditing(false);

      return savedData;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to save general info.",
      );

      throw caughtError;
    } finally {
      setIsSaving(false);
    }
  }

  function updateField<K extends keyof GeneralInfo>(
    field: K,
    value: GeneralInfo[K],
  ) {
    setEditableGeneralInfo((current) =>
      current
        ? {
            ...current,
            [field]: value,
          }
        : current,
    );
  }

  return {
    generalInfo,
    editableGeneralInfo,

    isEditing,
    isLoading,
    isSaving,
    error,

    loadGeneralInfo,

    startEditing,
    cancelEditing,
    saveEditing,

    updateField,
  };
}
