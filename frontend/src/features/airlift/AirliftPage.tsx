import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useEffect, useMemo, useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";

import { AirliftHeaderCard } from "./components/AirliftHeaderCard";
import { AirliftStepTable } from "./components/AirliftStepTable";
import { AirliftReceptionCard } from "./components/AirliftReceptionCard";
import { AirliftPrintView } from "./components/AirliftPrintView";
import { AirliftSessionBar } from "./components/AirliftSessionBar";
import { AirliftPageActions } from "./components/AirliftPageActions";

import { useAirlift } from "./hooks/useAirlift";
import { useAirliftPageData } from "./hooks/useAirliftPageData";
import { deleteAirliftSession, listAirliftReports } from "./api";
import { AIRLIFT_SESSION_TEXT } from "./utils/airliftSessionLabels";
import { sortAirliftSessions } from "./utils/airliftSessions";
import type {
  AirliftHeader,
  AirliftReportSummary,
} from "./types";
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

  const { employees, sourcesError, sourcesReady, derivedHeader, defaults } =
    useAirliftPageData(hole, generalInfo);

  const printRef = useRef<HTMLDivElement>(null);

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

        <AirliftPageActions
          locale={locale}
          labels={labels}
          hasActiveReport={Boolean(activeReport)}
          isEditing={isEditing}
          isSaving={isSaving}
          isLoading={isLoading}
          sessionsLoading={sessionsLoading}
          deletingSession={deletingSession}
          selectedReportId={selectedReportId}
          sourcesReady={sourcesReady}
          onEdit={startEditing}
          onDeleteSession={handleDeleteSession}
          onPrint={handlePrint}
          onCancel={cancelEditing}
          onSave={handleSave}
        />
      </div>

      {hole && (
        <AirliftSessionBar
          labels={labels}
          sessions={sessions}
          selectedReportId={selectedReportId}
          runNumbers={runNumbers}
          sessionsLoading={sessionsLoading}
          sessionsError={sessionsError}
          deletingSession={deletingSession}
          isEditing={isEditing}
          isSaving={isSaving}
          isLoading={isLoading}
          onNewReport={startNewReport}
          onSelectReport={setSelectedReportId}
        />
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
