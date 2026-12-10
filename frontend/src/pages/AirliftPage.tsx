import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useEffect, useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";

import { AirliftHeaderCard } from "../components/airlift/AirliftHeaderCard";
import { AirliftStepTable } from "../components/airlift/AirliftStepTable";
import { AirliftReceptionCard } from "../components/airlift/AirliftReceptionCard";
import { AirliftPrintView } from "../components/airlift/AirliftPrintView";

import { useAirlift } from "../hooks/useAirlift";
import { deleteAirliftSession, listAirliftReports } from "../api/airlift.api";
import { fetchInputReport } from "../api/inputReport.api";
import { fetchTubingInstruction } from "../api/tubingInstruction.api";
import type { InputReportModel } from "../types/inputReport.types";
import type { TubingInstructionModel } from "../types/tubingInstruction.types";
import { AIRLIFT_SESSION_TEXT } from "../utils/airliftSessionLabels";
import { sortAirliftSessions } from "../utils/airliftSessions";
import type {
  AirliftHeader,
  AirliftReportSummary,
} from "../types/airlift.types";
import { useReference } from "#shared/hooks/useReference.ts";
import { employeeName } from "#shared/utils/employeeName.ts";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";
import { useUnsavedChanges } from "#shared/hooks/useUnsavedChanges.ts";

export function AirliftPage() {
  const { locale } = useTranslation();
  const labels = AIRLIFT_SESSION_TEXT[locale];
  const [sessions, setSessions] = useState<AirliftReportSummary[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [deletingSession, setDeletingSession] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const listRequestId = useRef(0);
  const project = useSelectedHoleStore((state) => state.project);
  const hole = useSelectedHoleStore((state) => state.hole);
  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);

  const { employees, subcontractors, casingEquipments, screenMaterials } =
    useReference();

  // Read realised logging depths and the physically installed tubing depth.
  // The source belongs to the selected hole, not to a specific Airlift Run.
  const [sources, setSources] = useState<{
    holeId: string;
    input: InputReportModel | null;
    tubing: TubingInstructionModel | null;
  } | null>(null);
  const [sourcesError, setSourcesError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSources(null);
    setSourcesError(null);
    if (!hole?.holeId) return;

    const holeId = hole.holeId;
    void Promise.all([fetchInputReport(holeId), fetchTubingInstruction(holeId)])
      .then(([input, tubing]) => {
        if (!cancelled) setSources({ holeId, input, tubing });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSourcesError(
            error instanceof Error
              ? error.message
              : "Unable to load WellCAD/Tubing data.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [hole?.holeId]);

  const sourcesReady = Boolean(hole && sources?.holeId === hole.holeId);
  const derivedHeader = useMemo((): Partial<AirliftHeader> | null => {
    if (!sourcesReady || !sources) return null;

    const casingEquipment =
      (sources.tubing?.intervals ?? [])
        .map((interval) =>
          casingEquipments.find((item) => item.id === interval.tubeTypeId),
        )
        .find((item) => item?.caseType === "UpperCasing") ??
      (sources.tubing?.intervals ?? [])
        .map((interval) =>
          casingEquipments.find((item) => item.id === interval.tubeTypeId),
        )
        .find((item) => item?.caseType === "LowerCasing");
    const screenMaterial = screenMaterials.find(
      (item) => item.id === generalInfo?.screenMaterialId,
    );

    // Only override fields backed by an available source. Missing source data
    // must not silently erase values in already-saved sessions.
    const derived: Partial<AirliftHeader> = {};
    if (sources.input?.topScreenRealisedM != null) {
      derived.screenTopM = sources.input.topScreenRealisedM;
    }
    if (sources.input?.bottomScreenRealisedM != null) {
      derived.screenBottomM = sources.input.bottomScreenRealisedM;
    }
    if (sources.tubing?.tubingBottomDepth != null) {
      derived.theoreticalDepthM = sources.tubing.tubingBottomDepth;
    }
    // These are complete AirliftPipe values, not just partial pipe patches.
    // Only build a pipe when some authoritative information is available.
    if (casingEquipment || generalInfo?.nominalDiameterUpperCasing != null) {
      derived.casing = {
        role: "casing",
        type: casingEquipment?.nameEn ?? "",
        insideDiameterMm: generalInfo?.nominalDiameterUpperCasing ?? null,
      };
    }
    if (
      screenMaterial ||
      generalInfo?.nominalDiameterLowerCasing != null ||
      generalInfo?.nominalDiameterUpperCasing != null
    ) {
      derived.screen = {
        role: "screen",
        type: screenMaterial?.name ?? "",
        insideDiameterMm:
          generalInfo?.nominalDiameterLowerCasing ??
          generalInfo?.nominalDiameterUpperCasing ??
          null,
      };
    }
    return derived;
  }, [sourcesReady, sources, casingEquipments, screenMaterials, generalInfo]);

  const printRef = useRef<HTMLDivElement>(null);

  // Only used when a hole has no sheet yet and a blank one is created.
  const defaults = useMemo(
    () => ({
      header: {
        wellId: hole?.holeId ?? "",
        theoreticalDepthM: null,
        casing: {
          role: "casing" as const,
          type: "",
          insideDiameterMm: generalInfo?.nominalDiameterUpperCasing ?? null,
        },
        screen: {
          role: "screen" as const,
          type: "",
          insideDiameterMm: generalInfo?.nominalDiameterLowerCasing ?? null,
        },
        compressorType:
          subcontractors.find(
            (item) => item.id === generalInfo?.subContractorId,
          )?.name ?? "",
      },

      reception: {
        supervisor: employeeName(
          employees.find((item) => item.id === generalInfo?.supervisorId),
        ),
        supervisorId: generalInfo?.supervisorId
          ? Number(generalInfo.supervisorId)
          : null,
        hydrogeologist: employeeName(
          employees.find((item) => item.id === generalInfo?.hydrogeologistId),
        ),
        hydrogeologistId: generalInfo?.hydrogeologistId
          ? Number(generalInfo.hydrogeologistId)
          : null,
      },
    }),
    [hole, generalInfo, employees, subcontractors],
  );

  const {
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
  } = useAirlift(hole?.holeId, defaults, selectedReportId, derivedHeader);

  const displayHeader: AirliftHeader = useMemo(
    () => (derivedHeader ? { ...header, ...derivedHeader } : header),
    [header, derivedHeader],
  );

  // One hole may now have many separate Airlift sessions.
  // A request token prevents slow responses for a previous hole replacing the list.
  useEffect(() => {
    const requestId = ++listRequestId.current;
    setSelectedReportId(null);
    setSessions([]);
    setSessionsError(null);
    if (!hole?.holeId) {
      setSessionsLoading(false);
      return;
    }
    setSessionsLoading(true);
    void listAirliftReports(hole.holeId)
      .then((items) => {
        if (requestId !== listRequestId.current) return;
        setSessions(sortAirliftSessions(items));
        setSelectedReportId(sortAirliftSessions(items)[0]?.id ?? null);
      })
      .catch((error: unknown) => {
        if (requestId !== listRequestId.current) return;
        setSessionsError(
          error instanceof Error
            ? error.message
            : "Failed to list Airlift sessions.",
        );
      })
      .finally(() => {
        if (requestId === listRequestId.current) setSessionsLoading(false);
      });
    return () => {
      ++listRequestId.current;
    };
  }, [hole?.holeId]);

  async function handleSave() {
    if (!sourcesReady) return;
    const saved = await saveEditing();
    if (!saved) return;
    // The session is already saved even if refreshing the list fails.
    setSelectedReportId(saved.id);
    try {
      const items = await listAirliftReports(saved.drillHoleId);
      setSessions(sortAirliftSessions(items));
      setSessionsError(null);
    } catch (error) {
      setSessionsError(
        error instanceof Error
          ? error.message
          : "Failed to refresh session list.",
      );
    }
  }

  async function handleDeleteSession() {
    if (
      !hole?.holeId ||
      !selectedReportId ||
      !activeReport ||
      isEditing ||
      isSaving ||
      isLoading ||
      deletingSession
    )
      return;
    if (
      activeReport.id !== selectedReportId ||
      activeReport.drillHoleId !== hole.holeId
    )
      return;

    const currentHoleId = hole.holeId;
    const targetId = selectedReportId;
    const target = sessions.find((session) => session.id === targetId);
    if (!target) return;

    const ordered = [...sessions].reverse();
    const runNumber =
      ordered.findIndex((session) => session.id === targetId) + 1;
    const prompt =
      locale === "mn"
        ? `Run ${runNumber} (${target.headerDate || "огноогүй"}) бүртгэлийг болон түүний бүх Development Steps-ийг бүрмөсөн устгах уу? Input Report өөрчлөгдөхгүй.`
        : locale === "fr"
          ? `Supprimer définitivement Run ${runNumber} (${target.headerDate || "sans date"}) et toutes ses étapes ? Le rapport d'entrée ne sera pas modifié.`
          : `Permanently delete Run ${runNumber} (${target.headerDate || "no date"}) and all its Development Steps? Input Report will not be changed.`;
    if (!window.confirm(prompt)) return;

    setDeletingSession(true);
    setSessionsError(null);
    try {
      await deleteAirliftSession(currentHoleId, targetId);
      // Ignore a delayed response when the user switched drillholes.
      if (useSelectedHoleStore.getState().hole?.holeId !== currentHoleId)
        return;
      // Optimistically remove the deleted ID, even if the follow-up listing fails.
      const remaining = sessions.filter((session) => session.id !== targetId);
      setSessions(remaining);
      setSelectedReportId(remaining[0]?.id ?? null);
      try {
        const refreshed = sortAirliftSessions(
          await listAirliftReports(currentHoleId),
        );
        if (useSelectedHoleStore.getState().hole?.holeId !== currentHoleId)
          return;
        setSessions(refreshed);
        setSelectedReportId(refreshed[0]?.id ?? null);
      } catch {
        // Delete succeeded; keep the local session list instead of claiming deletion failed.
      }
    } catch (caughtError) {
      if (useSelectedHoleStore.getState().hole?.holeId === currentHoleId) {
        setSessionsError(
          caughtError instanceof Error
            ? caughtError.message
            : "Failed to delete Airlift session.",
        );
      }
    } finally {
      setDeletingSession(false);
    }
  }

  // Display numbering only. Actual writes continue to use the immutable report Id.
  // The oldest saved session is Run 1; dates may repeat, so use the full session ordering.
  const runNumbers = useMemo(() => {
    const ordered = [...sessions].reverse();
    return new Map(ordered.map((session, index) => [session.id, index + 1]));
  }, [sessions]);

  const activeRunNumber = activeReport
    ? runNumbers.get(activeReport.id)
    : undefined;

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle:
      `Airlift development ${header.wellId || ""} ${header.date || ""}`.trim(),
  });

  /*
   * Edits were discarded silently when another sidebar item was
   * clicked. (TC-AIR-608)
   */
  useUnsavedChanges({
    isDirty: isEditing,
    message: labels.unsaved,
  });

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-5">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            <LocalizedText messageKey="ui.airliftDevelopment" />
          </h1>
          <p className="text-sm text-slate-500">
            {labels.supervision}
            {hole ? ` · ${hole.holeId}` : ""}
            {project ? ` · ${project.projectId}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {activeReport && !isEditing && (
            <>
              <button
                onClick={startEditing}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
              >
                <LocalizedText messageKey="action.edit" />
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleDeleteSession();
                }}
                disabled={
                  deletingSession ||
                  isLoading ||
                  sessionsLoading ||
                  !selectedReportId
                }
                className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingSession
                  ? locale === "mn"
                    ? "Устгаж байна…"
                    : locale === "fr"
                      ? "Suppression…"
                      : "Deleting…"
                  : locale === "mn"
                    ? "Run устгах"
                    : locale === "fr"
                      ? "Supprimer Run"
                      : "Delete Run"}
              </button>

              <button
                onClick={handlePrint}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
              >
                <LocalizedText messageKey="action.print" />
              </button>
            </>
          )}

          {isEditing && (
            <>
              <button
                onClick={cancelEditing}
                disabled={isSaving}
                className="
                  rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm
                  hover:bg-slate-300
                  disabled:cursor-not-allowed disabled:opacity-60
                "
              >
                <LocalizedText messageKey="action.cancel" />
              </button>

              <button
                onClick={() => {
                  void handleSave().catch(() => {
                    // The error is shown from the hook state.
                  });
                }}
                disabled={isSaving || !sourcesReady}
                className="
                  rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm
                  hover:bg-green-700
                  disabled:cursor-not-allowed disabled:bg-slate-300
                "
              >
                {isSaving ? (
                  labels.saving
                ) : (
                  <LocalizedText messageKey="action.save" />
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {hole && (
        <section className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              {labels.heading}
            </h2>
            {!isEditing && (
              <button
                type="button"
                onClick={startNewReport}
                disabled={
                  sessionsLoading || isLoading || isSaving || deletingSession
                }
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                + {labels.newAirlift}
              </button>
            )}
          </div>
          {sessionsLoading && (
            <p className="mt-2 text-sm text-slate-500">{labels.loading}</p>
          )}
          {!sessionsLoading && sessions.length === 0 && !sessionsError && (
            <p className="mt-2 text-sm text-slate-500">{labels.noSessions}</p>
          )}
          {sessionsError && (
            <p className="mt-2 text-sm text-red-700" role="alert">
              {sessionsError}
            </p>
          )}
          {sessions.length > 0 && (
            <div
              className="mt-3 flex flex-wrap gap-2"
              role="group"
              aria-label={labels.heading}
            >
              {sessions.map((session) => (
                <button
                  key={session.id}
                  type="button"
                  disabled={
                    isEditing ||
                    isSaving ||
                    sessionsLoading ||
                    isLoading ||
                    deletingSession
                  }
                  onClick={() => setSelectedReportId(session.id)}
                  aria-pressed={selectedReportId === session.id && !isEditing}
                  className={`rounded-lg border px-3 py-2 text-left text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60 ${
                    selectedReportId === session.id && !isEditing
                      ? "border-blue-500 bg-blue-50 text-blue-900"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                  }`}
                >
                  <span className="block font-semibold">
                    Run {runNumbers.get(session.id)} · {labels.sessionDate}:{" "}
                    {session.headerDate || "—"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {!hole && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <LocalizedText messageKey="ui.noDrillholeIsSelectedPickOneOn" />
        </div>
      )}

      {hole && isLoading && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          <LocalizedText messageKey="ui.loadingTheDevelopmentSheet" />
        </div>
      )}

      {sourcesError && (
        <div
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          Could not load Input Report / Tubing Instruction: {sourcesError}
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {hole &&
        !sessionsLoading &&
        !sessionsError &&
        !isLoading &&
        isMissing &&
        !isEditing && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h3 className="text-lg font-semibold text-slate-700">
              {labels.missing} {hole.holeId}
            </h3>
          </div>
        )}

      {activeReport && (
        <>
          <AirliftHeaderCard
            header={displayHeader}
            isReadOnly={!isEditing}
            isDerivedReadOnly
            onUpdateField={updateHeaderField}
            onUpdatePipe={updatePipe}
            onUpdateColumn={updateColumn}
          />

          {activeRunNumber !== undefined && (
            <p
              className="mb-2 text-sm font-semibold text-slate-700"
              aria-live="polite"
            >
              SPR after development · Run {activeRunNumber}
            </p>
          )}
          <AirliftReceptionCard
            employees={employees}
            reception={reception}
            isReadOnly={!isEditing}
            onUpdateField={updateReceptionField}
          />

          <AirliftStepTable
            steps={steps}
            isReadOnly={!isEditing}
            totals={totals}
            onUpdateStep={updateStep}
            onAddStep={addStep}
            onRemoveStep={removeStep}
          />

          {/* Off-screen copy of the paper sheet, this is what gets printed. */}
          <div className="fixed left-[-9999px] top-0">
            <AirliftPrintView
              printRef={printRef}
              header={displayHeader}
              steps={steps}
              reception={reception}
              totals={totals}
            />
          </div>
        </>
      )}
    </div>
  );
}
