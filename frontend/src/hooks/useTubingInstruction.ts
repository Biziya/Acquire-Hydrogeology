import { useCallback, useEffect, useState } from "react";

import {
  fetchTubingInstruction,
  updateTubingInstruction,
} from "../api/tubingInstruction.api";
import type { GeneralInfo } from "../types/generalInfo.types";
import type {
  TubingInstructionModel,
  TubingInterval,
} from "../types/tubingInstruction.types";
import { createId } from "../components/helper/createId";

export function useTubingInstruction(drillHoleId: string | null | undefined) {
  const [tubingInstruction, setTubingInstruction] =
    useState<TubingInstructionModel | null>(null);

  const [editableTubingInstruction, setEditableTubingInstruction] =
    useState<TubingInstructionModel | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const loadTubingInstruction = useCallback(
    async (
      selectedDrillHoleId: string,
    ): Promise<TubingInstructionModel | null> => {
      try {
        setIsLoading(true);
        setError(null);
        setIsEditing(false);

        const data = await fetchTubingInstruction(selectedDrillHoleId);

        setTubingInstruction(data ? structuredClone(data) : null);
        setEditableTubingInstruction(data ? structuredClone(data) : null);

        return data;
      } catch (caughtError) {
        setTubingInstruction(null);
        setEditableTubingInstruction(null);

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Failed to load tubing instruction.",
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
      setTubingInstruction(null);
      setEditableTubingInstruction(null);
      setIsEditing(false);
      setError(null);

      return;
    }

    void loadTubingInstruction(drillHoleId).catch(() => {
      // Error is already stored in the hook.
    });
  }, [drillHoleId, loadTubingInstruction]);

  function startEditing() {
    if (!tubingInstruction) {
      return;
    }

    setEditableTubingInstruction(structuredClone(tubingInstruction));
    setIsEditing(true);
    setError(null);
  }

  function startNewTubingInstruction(
    generalInfo?: GeneralInfo | null,
    screenMaterialName?: string | null,
    // Requested drilling depth from General Info (not acQuire's realised depth).
    instructionDepth?: number | null,
  ) {
    if (!drillHoleId) {
      return;
    }

    const blank: TubingInstructionModel = {
      id: "",
      drillHoleId,
      description: "",
      diameterDn: generalInfo?.nominalDiameterUpperCasing ?? null,
      diameterOd: generalInfo?.nominalDiameterLowerCasing ?? null,
      temperatureControl: null,
      screenMaterial: screenMaterialName ?? null,
      centralizerCount: generalInfo?.numberOfCentraliser ?? null,
      groundLevelDepth: null,
      tubingTopDepth: null,
      tubingBottomDepth: null,
      screenTopDepth: null,
      screenBottomDepth: null,
      gravelTopDepth: null,
      gravelBottomDepth: null,
      totalDepth: instructionDepth ?? null,
      waterLevelDepth: null,
      intervals: [],
      createdDate: new Date().toISOString(),
    };

    setEditableTubingInstruction(blank);
    setIsEditing(true);
    setError(null);
  }

  function cancelEditing() {
    setEditableTubingInstruction(
      tubingInstruction ? structuredClone(tubingInstruction) : null,
    );

    setIsEditing(false);
    setError(null);
  }

  function updateReportField<K extends keyof TubingInstructionModel>(
    field: K,
    value: TubingInstructionModel[K],
  ) {
    setEditableTubingInstruction((current) =>
      current
        ? {
            ...current,
            [field]: value,
          }
        : current,
    );
  }

  function setIntervals(rows: TubingInterval[]) {
    setEditableTubingInstruction((current) =>
      current
        ? {
            ...current,
            intervals: structuredClone(rows),
          }
        : current,
    );
  }

  function addInterval() {
    setEditableTubingInstruction((current) => {
      if (!current) {
        return current;
      }

      const intervals = current.intervals ?? [];

      const maximumSequence = intervals.reduce(
        (maximum, interval) => Math.max(maximum, interval.sequence),
        0,
      );

      const previousInterval = intervals[intervals.length - 1];

      const newInterval: TubingInterval = {
        id: createId(),
        drillHoleId: current.drillHoleId,
        sequence: maximumSequence + 1,
        length: 0,
        diameter: previousInterval?.diameter ?? current.diameterDn ?? null,
        totalLength: previousInterval?.totalLength ?? null,
        tubeTypeId: previousInterval?.tubeTypeId ?? null,
        hasCentralizer: false,
        centralizerPosition: null,
      };

      return {
        ...current,
        intervals: [...intervals, newInterval],
      };
    });
  }

  function updateInterval(intervalId: string, patch: Partial<TubingInterval>) {
    setEditableTubingInstruction((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        intervals: (current.intervals ?? []).map((interval) =>
          interval.id === intervalId
            ? {
                ...interval,
                ...patch,
              }
            : interval,
        ),
      };
    });
  }

  function removeInterval(intervalId: string) {
    setEditableTubingInstruction((current) => {
      if (!current) {
        return current;
      }

      const remainingIntervals = (current.intervals ?? []).filter(
        (interval) => interval.id !== intervalId,
      );

      return {
        ...current,
        intervals: remainingIntervals.map((interval, index) => ({
          ...interval,
          sequence: index + 1,
        })),
      };
    });
  }

  async function saveEditing(instructionDepth: number | null): Promise<TubingInstructionModel | null> {
    if (!drillHoleId || !editableTubingInstruction) {
      return null;
    }

    try {
      setIsSaving(true);
      setError(null);

      // Adopt the server's copy: it assigns ids to new intervals and
      // renumbers their sequence to match their order.
      // Synchronise the stored copy only when a requested depth exists.
      // For legacy holes without one, preserve the existing database value
      // instead of silently deleting it. The report itself still shows blank
      // until the planned depth is entered in General Info.
      const savedReport = await updateTubingInstruction({
        ...editableTubingInstruction,
        totalDepth:
          instructionDepth ?? editableTubingInstruction.totalDepth,
      });

      setTubingInstruction(structuredClone(savedReport));
      setEditableTubingInstruction(structuredClone(savedReport));

      setIsEditing(false);

      return savedReport;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to save tubing instruction.",
      );

      throw caughtError;
    } finally {
      setIsSaving(false);
    }
  }

  const activeTubingInstruction: TubingInstructionModel | null = isEditing
    ? editableTubingInstruction
    : tubingInstruction;

  return {
    tubingInstruction,
    editableTubingInstruction,
    activeTubingInstruction,

    isEditing,
    isLoading,
    isSaving,
    error,

    loadTubingInstruction,

    startEditing,
    startNewTubingInstruction,
    cancelEditing,
    saveEditing,

    updateReportField,

    setIntervals,
    addInterval,
    updateInterval,
    removeInterval,
  };
}
