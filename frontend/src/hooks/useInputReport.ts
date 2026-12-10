import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { fetchInputReport, updateInputReport } from "../api/inputReport.api";
import { fetchSavedWellcadFields } from "#features/wellcad-import/api.ts";
import { mergeSavedWellcadIntoDraft } from "../utils/wellcad/mergeSavedWellcad";

import { createId } from "#shared/utils/createId.ts";

import type {
  InputReportAdditionalWork,
  InputReportModel,
} from "../types/inputReport.types";

function createEmptyReport(drillHoleId: string): InputReportModel {
  return {
    id: "",
    drillHoleId,

    cementPlugTopM: null,
    clayPlugTopM: null,
    gravelTopM: null,
    topScreenRealisedM: null,
    bottomScreenRealisedM: null,

    drillingStartDateTime: null,
    drillingEndDateTime: null,
    finalDepthM: null,

    cementPlugDensity: null,
    gelCementDensity: null,
    headCementDensity: null,

    circulationVolumeM3: null,
    waterQualityAfterCirculation: "",

    refusalOrPenaltyCriteria: false,
    penaltyLateDailyReport: false,
    refusalPoorSetting: false,

    supplyOfCementTon: null,
    acceptanceDate: null,
    deviationScreenM: null,
    loggingPhase4Date: null,
    loggingPhase4Spr: null,
    loggingPhase4Dll3: null,

    developments: [],
    additionalWork: [],
  };
}

function createAdditionalWork(
  inputReportId: string,
  sequence: number,
): InputReportAdditionalWork {
  return {
    id: createId(),
    inputReportId,
    sequence,
    task: "",
    date: null,
    startDateTime: null,
    endDateTime: null,
  };
}

export function useInputReport(drillHoleId: string | undefined) {
  const [report, setReport] = useState<InputReportModel | null>(null);
  const [editableReport, setEditableReport] = useState<InputReportModel | null>(
    null,
  );

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isWellcadPrefilling, setIsWellcadPrefilling] = useState(false);
  const [isMissing, setIsMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const newDraftSession = useRef(0);

  const loadReport = useCallback(async (holeId: string) => {
    newDraftSession.current++;
    setIsWellcadPrefilling(false);
    try {
      setIsLoading(true);
      setError(null);

      const data = await fetchInputReport(holeId);

      setReport(data ? structuredClone({ ...data, developments: [] }) : null);
      setEditableReport(data ? structuredClone({ ...data, developments: [] }) : null);
      setIsMissing(data === null);
      setIsEditing(false);

      return data;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to load the input report.",
      );

      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!drillHoleId) {
      setReport(null);
      setEditableReport(null);
      setIsMissing(false);

      return;
    }

    void loadReport(drillHoleId);
    return () => { newDraftSession.current++; };
  }, [drillHoleId, loadReport]);

  const activeReport = isEditing ? editableReport : report;

  const additionalWork = useMemo(
    () => activeReport?.additionalWork ?? [],
    [activeReport],
  );

  function startEditing() {
    newDraftSession.current++;
    setIsWellcadPrefilling(false);
    if (!report) {
      return;
    }

    setEditableReport(structuredClone(report));
    setIsEditing(true);
    setError(null);
  }

  function startNewReport() {
    if (!drillHoleId) return;
    const targetHoleId = drillHoleId;
    const session = ++newDraftSession.current;
    setIsWellcadPrefilling(true);
    setEditableReport(createEmptyReport(targetHoleId));
    setIsEditing(true);
    setIsMissing(false);
    setError(null);

    // The import exists independently from HG_InputReport. Load saved depths
    // into the NEW unsaved draft only; retain anything the user has entered.
    void fetchSavedWellcadFields(targetHoleId)
      .then((saved) => {
        if (!saved || newDraftSession.current !== session) return;
        setEditableReport((current) =>
          current && current.drillHoleId === targetHoleId
            ? mergeSavedWellcadIntoDraft(current, saved)
            : current,
        );
      })
      .catch((caught) => {
        if (newDraftSession.current !== session) return;
        setError(caught instanceof Error
          ? `Input Report created without WellCAD prefill: ${caught.message}`
          : "Could not load saved WellCAD measurements.");
      })
      .finally(() => {
        if (newDraftSession.current === session) setIsWellcadPrefilling(false);
      });
  }

  function cancelEditing() {
    newDraftSession.current++;
    setIsWellcadPrefilling(false);
    setEditableReport(report ? structuredClone(report) : null);
    setIsEditing(false);
    setIsMissing(report === null);
    setError(null);
  }

  async function saveEditing(): Promise<InputReportModel | null> {
    // Await the staged-depth lookup before the new report can be persisted.
    if (isWellcadPrefilling) return null;
    newDraftSession.current++;
    if (!editableReport) {
      return null;
    }

    try {
      setIsSaving(true);
      setError(null);

      const saved = await updateInputReport({ ...editableReport, developments: [] });

      setReport(structuredClone({ ...saved, developments: [] }));
      setEditableReport(structuredClone({ ...saved, developments: [] }));
      setIsEditing(false);
      setIsMissing(false);

      return saved;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to save the input report.",
      );

      throw caughtError;
    } finally {
      setIsSaving(false);
    }
  }

  function updateField<K extends keyof InputReportModel>(
    field: K,
    value: InputReportModel[K],
  ) {
    setEditableReport((current) =>
      current ? { ...current, [field]: value } : current,
    );
  }

  function updateAdditionalWork<K extends keyof InputReportAdditionalWork>(
    id: string,
    field: K,
    value: InputReportAdditionalWork[K],
  ) {
    setEditableReport((current) =>
      current
        ? {
            ...current,
            additionalWork: current.additionalWork.map((work) =>
              work.id === id ? { ...work, [field]: value } : work,
            ),
          }
        : current,
    );
  }

  function addAdditionalWork() {
    setEditableReport((current) =>
      current
        ? {
            ...current,
            additionalWork: [
              ...current.additionalWork,
              createAdditionalWork(current.id, current.additionalWork.length + 1),
            ],
          }
        : current,
    );
  }

  function removeAdditionalWork(id: string) {
    setEditableReport((current) =>
      current
        ? {
            ...current,
            additionalWork: current.additionalWork.filter(
              (work) => work.id !== id,
            ),
          }
        : current,
    );
  }

  return {
    report,
    activeReport,

    additionalWork,

    isEditing,
    isLoading,
    isSaving,
    isWellcadPrefilling,
    isMissing,
    error,

    reload: loadReport,
    startEditing,
    startNewReport,
    cancelEditing,
    saveEditing,

    updateField,


    updateAdditionalWork,
    addAdditionalWork,
    removeAdditionalWork,
  };
}
