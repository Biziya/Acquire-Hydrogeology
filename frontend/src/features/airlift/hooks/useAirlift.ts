import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  fetchAirliftReport,
  fetchAirliftReportById,
  updateAirliftReport,
} from "../api";
import { withCalculatedStepDurations } from "../utils/airliftDuration";

import {
  calculateTotals,
  createEmptyHeader,
  createEmptyReception,
  createEmptyReport,
} from "../utils/airliftCalculations";
import { normaliseAirliftReportDate } from "../utils/airliftReportDates";
import {
  withAddedStep,
  withColumn,
  withHeaderField,
  withoutStep,
  withPipe,
  withReceptionField,
  withStepPatch,
} from "../utils/airliftReportEdits";

import type {
  AirliftColumn,
  AirliftColumnKind,
  AirliftHeader,
  AirliftPipe,
  AirliftPipeRole,
  AirliftReception,
  AirliftReportModel,
  AirliftStep,
} from "../types";

type Defaults = {
  header?: Partial<AirliftHeader>;
  reception?: Partial<AirliftReception>;
};

export function useAirlift(
  drillHoleId: string | null | undefined,
  defaults: Defaults = {},
  selectedReportId?: string | null,
  derivedHeader?: Partial<AirliftHeader> | null,
) {
  const [report, setReport] = useState<AirliftReportModel | null>(null);
  const [editableReport, setEditableReport] =
    useState<AirliftReportModel | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  /** True when the hole has no development sheet on the server yet. */
  const [isMissing, setIsMissing] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const loadRequestId = useRef(0);

  const loadReport = useCallback(
    async (selectedDrillHoleId: string): Promise<AirliftReportModel | null> => {
      const token = ++loadRequestId.current;
      try {
        setIsLoading(true);
        setError(null);
        setIsEditing(false);
        setReport(null);
        setEditableReport(null);

        const data = await fetchAirliftReport(selectedDrillHoleId);
        if (token !== loadRequestId.current) return null;

        if (!data) {
          setReport(null);
          setEditableReport(null);
          setIsMissing(true);

          return null;
        }

        const normalised = normaliseAirliftReportDate(data);

        setReport(structuredClone(normalised));
        setEditableReport(structuredClone(normalised));
        setIsMissing(false);

        return normalised;
      } catch (caughtError) {
        if (token !== loadRequestId.current) return null;
        setReport(null);
        setEditableReport(null);
        setIsMissing(false);

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Failed to load the airlift development sheet.",
        );

        throw caughtError;
      } finally {
        if (token === loadRequestId.current) setIsLoading(false);
      }
    },
    [],
  );

  const loadReportById = useCallback(
    async (reportId: string, selectedHoleId: string): Promise<AirliftReportModel | null> => {
      const token = ++loadRequestId.current;
      try {
        setIsLoading(true);
        setError(null);
        setIsEditing(false);
        setReport(null);
        setEditableReport(null);
        const data = await fetchAirliftReportById(reportId);
        if (token !== loadRequestId.current) return null;
        if (!data || data.drillHoleId !== selectedHoleId) {
          // A saved session must belong to the currently selected hole.
          setReport(null);
          setEditableReport(null);
          setIsMissing(true);
          return null;
        }
        const normalised = normaliseAirliftReportDate(data);
        setReport(structuredClone(normalised));
        setEditableReport(structuredClone(normalised));
        setIsMissing(false);
        return normalised;
      } catch (caughtError) {
        if (token !== loadRequestId.current) return null;
        setError(caughtError instanceof Error
          ? caughtError.message : "Failed to load selected Airlift session.");
        throw caughtError;
      } finally {
        if (token === loadRequestId.current) setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!drillHoleId) {
      ++loadRequestId.current;
      setIsLoading(false);
      setReport(null);
      setEditableReport(null);
      setIsEditing(false);
      setIsMissing(false);
      setError(null);

      return;
    }

    if (selectedReportId === null) {
      ++loadRequestId.current;
      setIsLoading(false);
      // The list is empty, or a new session is about to be created.
      setReport(null);
      setEditableReport(null);
      setIsMissing(true);
      setIsEditing(false);
      setError(null);
      return;
    }

    const load = selectedReportId === undefined
      ? loadReport(drillHoleId) // Input Report still reads the latest session.
      : loadReportById(selectedReportId, drillHoleId);
    void load.catch(() => {
      // The error is already stored in the hook.
    });
  }, [drillHoleId, selectedReportId, loadReport, loadReportById]);

  function startEditing() {
    if (!report) {
      return;
    }

    setEditableReport(structuredClone(report));
    setIsEditing(true);
    setError(null);
  }

  /** Starts a blank sheet for a hole that has none on the server yet. */
  function startNewReport() {
    if (!drillHoleId) {
      return;
    }

    setEditableReport(
      createEmptyReport(drillHoleId, defaults.header, defaults.reception),
    );

    setIsEditing(true);
    setError(null);
  }

  function cancelEditing() {
    setEditableReport(report ? structuredClone(report) : null);
    setIsEditing(false);
    setError(null);
  }

  async function saveEditing(): Promise<AirliftReportModel | null> {
    if (!editableReport) {
      return null;
    }

    try {
      setIsSaving(true);
      setError(null);

      const mergedHeader = derivedHeader
        ? { ...editableReport.header, ...derivedHeader }
        : { ...editableReport.header };

      // Single column never retains water-column data after Save.
      // Enforce this before sending the payload to the backend.
      const headerForSave: AirliftHeader = mergedHeader.airliftTypeId === "SINGLE"
        ? {
            ...mergedHeader,
            waterColumn: {
              ...mergedHeader.waterColumn,
              kind: "water",
              isUsed: false,
              type: "",
              diameterMm: null,
              depthM: null,
            },
          }
        : mergedHeader;

      const payload: AirliftReportModel = {
        ...editableReport,
        header: headerForSave,
        steps: withCalculatedStepDurations(editableReport.steps).map((step, index) => ({
          ...step,
          sequence: index + 1,
        })),
      };

      // Adopt the server's copy: it assigns ids to new steps and to the
      // sheet itself the first time one is created for a hole.
      const savedReport = normaliseAirliftReportDate(await updateAirliftReport(payload));

      setReport(structuredClone(savedReport));
      setEditableReport(structuredClone(savedReport));

      setIsEditing(false);
      setIsMissing(false);

      return savedReport;
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Failed to save the airlift development sheet.",
      );

      throw caughtError;
    } finally {
      setIsSaving(false);
    }
  }

  const updateHeaderField = useCallback(
    <K extends keyof AirliftHeader>(field: K, value: AirliftHeader[K]) => {
      setEditableReport((current) => withHeaderField(current, field, value));
    },
    [],
  );

  const updatePipe = useCallback(
    (role: AirliftPipeRole, patch: Partial<AirliftPipe>) => {
      setEditableReport((current) => withPipe(current, role, patch));
    },
    [],
  );

  const updateColumn = useCallback(
    (kind: AirliftColumnKind, patch: Partial<AirliftColumn>) => {
      setEditableReport((current) => withColumn(current, kind, patch));
    },
    [],
  );

  const updateStep = useCallback(
    (stepId: string, patch: Partial<AirliftStep>) => {
      setEditableReport((current) => withStepPatch(current, stepId, patch));
    },
    [],
  );

  const addStep = useCallback((kind: AirliftStep["kind"]) => {
    setEditableReport((current) => withAddedStep(current, kind));
  }, []);

  const removeStep = useCallback((stepId: string) => {
    setEditableReport((current) => withoutStep(current, stepId));
  }, []);

  const updateReceptionField = useCallback(
    <K extends keyof AirliftReception>(
      field: K,
      value: AirliftReception[K],
    ) => {
      setEditableReport((current) => withReceptionField(current, field, value));
    },
    [],
  );

  const activeReport = isEditing ? editableReport : report;

  const header = activeReport?.header ?? createEmptyHeader();
  const steps = useMemo(
    () => withCalculatedStepDurations(activeReport?.steps ?? []),
    [activeReport],
  );

  /** Sheet A96: the reception depth falls back to the depth after development. */
  const reception = useMemo<AirliftReception>(() => {
    const current = activeReport?.reception ?? createEmptyReception();

    return {
      ...current,
      finalDepthM: current.finalDepthM ?? header.holeDepthAfterM,
    };
  }, [activeReport, header.holeDepthAfterM]);

  const totals = useMemo(() => calculateTotals(steps), [steps]);

  return {
    report,
    activeReport,

    header,
    steps,
    reception,
    totals,

    isEditing,
    isLoading,
    isSaving,
    isMissing,
    error,

    loadReport,

    startEditing,
    startNewReport,
    cancelEditing,
    saveEditing,

    updateHeaderField,
    updatePipe,
    updateColumn,

    updateStep,
    addStep,
    removeStep,

    updateReceptionField,
  };
}
