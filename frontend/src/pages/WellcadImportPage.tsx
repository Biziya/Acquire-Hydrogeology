import { WellcadImportPanel } from "../components/import/WellcadImportPanel";
import { useReference } from "#shared/hooks/useReference.ts";
import { StatusBanner } from "#shared/ui/StatusBanner.tsx";
import { Button } from "#shared/ui/Button.tsx";

/** Import WellCAD readings before or after creating an Input Report. */
export function WellcadImportPage() {
  const { projects, isProjectsLoading, projectsError, reloadProjects } = useReference();
  return (
    <div className="min-h-screen bg-slate-100 px-4 py-5">
      <header className="mb-5">
        <h1 className="text-lg font-semibold text-[var(--color-ink)]">WellCAD Import</h1>
        <p className="mt-1 text-[12px] text-[var(--color-ink-muted)]">
          Save selected WellCAD depths for a drillhole. An Input Report can be created afterward.
        </p>
      </header>
      {projectsError && <StatusBanner tone="error">
        {projectsError} <Button size="sm" onClick={reloadProjects}>Retry</Button>
      </StatusBanner>}
      {isProjectsLoading && <p className="mb-3 text-xs">Loading drillholes…</p>}
      <WellcadImportPanel projects={projects} />
    </div>
  );
}
