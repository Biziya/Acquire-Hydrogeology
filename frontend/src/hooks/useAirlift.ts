import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  fetchAirliftReport,
  fetchAirliftReportById,
  updateAirliftReport,
} from "../api/airlift.api";
import { withCalculatedStepDurations } from "../utils/airliftDuration";

import {
  calculateTotals,
  createEmptyHeader,
  createEmptyReception,
  createEmptyReport,
  createEmptyStep,
  normaliseReport,
} from "../utils/airliftCalculations";

import type {
  AirliftColumn,
  AirliftColumnKind,
  AirliftHeader,
  AirliftPipe,
  AirliftPipeRole,
  AirliftReception,
  AirliftReportModel,
  AirliftStep,
} from "../types/airlift.types";

/**
 * SQL Server can return a DATE through the legacy string model as
 * "11/13/2026 00:00:00". Native date inputs require "2026-11-13".
 * Keep date-only values in local calendar terms (no UTC conversion).
 */
function normaliseSprDate(value: string | null | undefined): string {
  if (!value) return "";
  const raw = value.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(raw);
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?\s*(?:AM|PM)?)?$/i.exec(raw);

  const year = Number(iso?.[1] ?? us?.[3]);
  const month = Number(iso?.[2] ?? us?.[1]);
  const day = Number(iso?.[3] ?? us?.[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return raw;
  }
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() + 1 !== month ||
    candidate.getUTCDate() !== day
  ) {
    return raw;
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function normaliseAirliftReportDate(report: AirliftReportModel): AirliftReportModel {
  const normalised = normaliseReport(report);
  return {
    ...normalised,
    reception: {
      ...normalised.reception,
      sprAfterDevelopment: normaliseSprDate(normalised.reception.sprAfterDevelopment),
    },
  };
}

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
      setEditableReport((current) =>
        current
          ? {
              ...current,
              header: {
                ...current.header,
                [field]: value,
              },
            }
          : current,
      );
    },
    [],
  );

  const updatePipe = useCallback(
    (role: AirliftPipeRole, patch: Partial<AirliftPipe>) => {
      setEditableReport((current) =>
        current
          ? {
              ...current,
              header: {
                ...current.header,
                [role]: {
                  ...current.header[role],
                  ...patch,
                },
              },
            }
          : current,
      );
    },
    [],
  );

  const updateColumn = useCallback(
    (kind: AirliftColumnKind, patch: Partial<AirliftColumn>) => {
      const field = kind === "air" ? "airColumn" : "waterColumn";

      setEditableReport((current) =>
        current
          ? {
              ...current,
              header: {
                ...current.header,
                [field]: (() => {
                  const updated = { ...current.header[field], ...patch };
                  return {
                    ...updated,
                    isUsed:
                      updated.diameterMm !== null ||
                      updated.depthM !== null ||
                      (kind === "water" && updated.type.trim().length > 0),
                  };
                })(),
              },
            }
          : current,
      );
    },
    [],
  );

  const updateStep = useCallback(
    (stepId: string, patch: Partial<AirliftStep>) => {
      setEditableReport((current) =>
        current
          ? {
              ...current,
              steps: current.steps.map((step) =>
                step.id === stepId
                  ? {
                      ...step,
                      ...patch,
                    }
                  : step,
              ),
            }
          : current,
      );
    },
    [],
  );

  const addStep = useCallback((kind: AirliftStep["kind"]) => {
    setEditableReport((current) => {
      if (!current) {
        return current;
      }

      const startCount = current.steps.filter(
        (step) => step.kind === "start",
      ).length;

      return {
        ...current,
        steps: [
          ...current.steps,
          createEmptyStep(
            current.id,
            current.steps.length + 1,
            kind,
            kind === "start" ? `Start ${startCount + 1}` : "Stop",
          ),
        ],
      };
    });
  }, []);

  const removeStep = useCallback((stepId: string) => {
    setEditableReport((current) =>
      current
        ? {
            ...current,
            steps: current.steps
              .filter((step) => step.id !== stepId)
              .map((step, index) => ({
                ...step,
                sequence: index + 1,
              })),
          }
        : current,
    );
  }, []);

  const updateReceptionField = useCallback(
    <K extends keyof AirliftReception>(
      field: K,
      value: AirliftReception[K],
    ) => {
      setEditableReport((current) =>
        current
          ? {
              ...current,
              reception: {
                ...current.reception,
                [field]: value,
              },
            }
          : current,
      );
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
