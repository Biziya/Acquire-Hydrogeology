import { useEffect, useRef, useState } from "react";

import { fetchGeneralInfo } from "../api/generalInfo.api";
import { DrillholeSelector } from "../components/helper/DrillholeSelector";
import { WellDataPresenceForPassport } from "../components/summary/WellDataPresenceTable";
import { ButtonLink } from "#shared/ui/Button.tsx";
import { useReference } from "#shared/hooks/useReference.ts";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";
import type { Drillhole, Project } from "#shared/types/common.types.ts";
import { createEmptyGeneralInfo } from "../hooks/useGeneralInfo";

/**
 * Read-only entry point for the currently applied well.
 * It never writes General Info; selecting a hole only fetches the existing
 * record and updates the session's applied-hole store.
 */
export function WellPassportPage() {
  const selectedProject = useSelectedHoleStore((state) => state.project);
  const selectedHole = useSelectedHoleStore((state) => state.hole);
  const selectedGeneralInfo = useSelectedHoleStore((state) => state.generalInfo);
  const setSelection = useSelectedHoleStore((state) => state.setSelection);

  const { projects, isProjectsLoading, projectsError, reloadProjects } = useReference();
  const selectedKey = selectedProject && selectedHole
    ? `${selectedProject.projectId}::${selectedHole.holeId}`
    : "";
  const [pendingKey, setPendingKey] = useState(selectedKey);
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const applyRequest = useRef(0);

  useEffect(() => {
    setPendingKey(selectedKey);
  }, [selectedKey]);

  // Ignore stale requests if the page is unmounted while a fetch is pending.
  useEffect(() => () => {
    applyRequest.current += 1;
  }, []);

  async function applyHole(project: Project, hole: Drillhole) {
    const request = ++applyRequest.current;
    setIsApplying(true);
    setApplyError(null);
    try {
      const info = (await fetchGeneralInfo(hole.holeId))
        ?? createEmptyGeneralInfo(hole.holeId, project.projectId);
      if (request !== applyRequest.current) return;
      setSelection(project, hole, info);
    } catch (error) {
      if (request !== applyRequest.current) return;
      setApplyError(error instanceof Error ? error.message : "Unable to load well information.");
    } finally {
      if (request === applyRequest.current) setIsApplying(false);
    }
  }

  const details: Array<[string, string | number | null | undefined]> = selectedHole
    ? [
        ["Project", selectedProject?.projectId],
        ["Borehole ID", selectedHole.holeId],
        ["Well status", selectedHole.holeStatus],
        ["Hole purpose", selectedHole.holePurpose],
        ["Sub-purpose", selectedHole.subPurpose],
        ["Prospect", selectedHole.prospect],
        ["Tenement", selectedHole.tenement],
        ["Final depth (m)", selectedHole.maxDepth],
        ["Start date (source)", selectedHole.startDate],
        ["End date (source)", selectedHole.endDate],
        ["Grid", selectedHole.grid],
        ["Coordinate set", selectedHole.coordinateSet],
        ["X", selectedHole.x],
        ["Y", selectedHole.y],
        ["Z", selectedHole.z],
        ["Instruction depth (m)", selectedGeneralInfo?.finalDepthInstruction],
      ]
    : [];

  return (
    <main className="min-h-screen bg-[var(--color-page)] p-4 sm:p-6">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-[var(--color-ink)]">Well Passport</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Select the well you are working on. The information below is read-only.
        </p>
      </div>

      <DrillholeSelector
        projects={projects}
        selectedHoleKey={pendingKey}
        isProjectsLoading={isProjectsLoading}
        isEditing={isApplying}
        projectsError={projectsError}
        onChangeHole={setPendingKey}
        onApplyHole={(project, hole) => { void applyHole(project, hole); }}
        onReloadProjects={reloadProjects}
      />

      {isApplying && <p role="status" className="mb-4 text-sm text-slate-600">Loading well data…</p>}
      {applyError && (
        <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Could not apply well: {applyError}. The previously selected well is unchanged.
        </p>
      )}

      {!selectedHole ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          No well selected. Choose a project and borehole above, then select Apply.
        </section>
      ) : (
        <>
          <section className="mb-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="break-all text-lg font-semibold text-slate-900">{selectedHole.holeId}</h2>
                <p className="text-xs text-slate-500">Applied well · read-only source data</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                Read only
              </span>
            </div>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
              {details.map(([label, value]) => (
                <div key={label} className="border-b border-slate-100 pb-2">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-1 break-words text-sm font-medium text-slate-900">
                    {value === null || value === undefined || value === "" ? "—" : String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <WellDataPresenceForPassport holeId={selectedHole.holeId} />

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-base font-semibold text-slate-900">Well reports</h2>
            <p className="mb-4 text-sm text-slate-500">View or print reports for the applied well.</p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink to={`/completion-report/${encodeURIComponent(selectedHole.holeId)}`}>
                Completion Report
              </ButtonLink>
              <ButtonLink to={`/final-report/${encodeURIComponent(selectedHole.holeId)}`}>
                Final Report
              </ButtonLink>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
