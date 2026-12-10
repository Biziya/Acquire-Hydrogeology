import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useReference } from "#shared/hooks/useReference.ts";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";
import { useMasterfileImport } from "./hooks/useMasterfileImport";
import { useImportCoverage } from "./hooks/useImportCoverage";

import { fetchGeneralInfo } from "#features/general-info/api.ts";
import { createEmptyGeneralInfo } from "#features/general-info/hooks/useGeneralInfo.ts";

import { Button } from "#shared/ui/Button.tsx";
import { StatusBanner } from "#shared/ui/StatusBanner.tsx";

import { ImportReviewPanel } from "./components/ImportReviewPanel";
import { ImportCoverageTable } from "./components/ImportCoverageTable";

import type { MasterfileReference } from "./utils/resolveMasterfile";
import type { Drillhole, Project } from "#shared/types/common.types.ts";
import { employeeName } from "#shared/utils/employeeName.ts";

/**
 * The import landing page.
 *
 * Two jobs on one screen, because they are two halves of the same
 * question. The top half takes a masterfile and shows exactly what it
 * would write before writing anything. The bottom half lists every
 * drillhole with the sheets it is still missing, which is how you know
 * which masterfile to go and find next.
 */

export function ImportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const reference = useReference();
  const {
    projects,
    clients,
    subcontractors,
    suppliers,
    employees,
    rigs,
    screenMaterials,
    gravelSizes,
    clayPlugTypes,
    threadTypes,
    diameters,
    casingEquipments,
    completionPhases,
    isProjectsLoading,
    projectsError,
    reloadProjects,
  } = reference;

  const setSelection = useSelectedHoleStore((state) => state.setSelection);

  const masterfileReference: MasterfileReference = useMemo(
    () => ({
      clients,
      subContractors: subcontractors,
      suppliers,
      /*
       * The importer matches an employee by the name written in the
       * workbook, and its reference lists are {id, name} pairs. The
       * Name column is being dropped, so the name is composed here
       * rather than inside resolveMasterfile.
       */
      employees: employees.map((employee) => ({
        id: employee.id,
        name: employeeName(employee),
      })),
      rigs,
      screenMaterials,
      gravelSizes,
      clayPlugTypes,
      threadTypes,
      diameters,
      casingEquipments,
      completionPhases,
    }),
    [
      clients,
      subcontractors,
      suppliers,
      employees,
      rigs,
      screenMaterials,
      gravelSizes,
      clayPlugTypes,
      threadTypes,
      diameters,
      casingEquipments,
      completionPhases,
    ],
  );

  const {
    fileName,
    resolved,
    targets,
    isReading,
    isSaving,
    error,
    outcomes,
    overrides,
    correct,
    readFile,
    toggleTarget,
    save,
    reset,
  } = useMasterfileImport();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFile(file: File | undefined) {
    if (!file) return;

    void readFile(file, masterfileReference, projects);
  }

  const coverage = useImportCoverage(reference);

  /**
   * Opens a hole on General Info, applied and ready.
   *
   * Same two steps the General Info page takes when you press Apply:
   * load the sheet, then put it in the store. A hole with no sheet yet
   * gets a blank one rather than being refused, so a well that has only
   * just been created can still be opened from here.
   */
  async function openHole(project: Project, hole: Drillhole) {
    let generalInfo = null;

    try {
      generalInfo = await fetchGeneralInfo(hole.holeId);
    } catch {
      generalInfo = null;
    }

    setSelection(
      project,
      hole,
      generalInfo ?? createEmptyGeneralInfo(hole.holeId, project.projectId),
    );

    navigate("/general-info");
  }

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      <header className="border-b border-[var(--color-rule)] bg-[var(--color-sheet)] px-4 py-3 sm:px-6">
        <h1 className="text-[15px] font-semibold leading-none text-[var(--color-ink)]">
          <LocalizedText messageKey="nav.import" /></h1>

        <p className="mt-1.5 text-[12px] leading-none text-[var(--color-ink-muted)]">
          <LocalizedText messageKey="ui.readAHoleSMasterfileIntoThe" /></p>
      </header>

      <div className="space-y-8 px-4 py-5 sm:px-6">
        {/* ---------------- import ---------------- */}

        <section>
          <h2 className="mb-2 text-[13px] font-semibold text-[var(--color-ink)]">
            <LocalizedText messageKey="ui.masterfileImport" /></h2>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              handleFile(event.dataTransfer.files[0]);
            }}
            className={`
              rounded-lg border-2 border-dashed p-6 text-center
              transition-colors
              ${
                isDragging
                  ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]"
                  : "border-[var(--color-rule)] bg-[var(--color-sheet)]"
              }
            `}
          >
            <p className="text-[13px] text-[var(--color-ink)]">
              <LocalizedText messageKey="ui.dropAMasterfileHereOr" /></p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xlsm"
              className="hidden"
              onChange={(event) => handleFile(event.target.files?.[0])}
            />

            <div className="mt-2 flex items-center justify-center gap-2">
              <Button
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                disabled={isReading || isProjectsLoading}
              >
                {isReading ? t("dynamic.importReading") : t("dynamic.chooseFile")}
              </Button>

              {fileName && (
                <Button variant="quiet" onClick={reset} disabled={isSaving}>
                  <LocalizedText messageKey="ui.clear" /></Button>
              )}
            </div>

            <p className="mt-2 text-[11px] text-[var(--color-ink-faint)]">
              <LocalizedText messageKey="ui.oneFilePerHoleXlsxOrXlsm" /></p>
          </div>

          {error && (
            <div className="mt-3">
              <StatusBanner tone="error">{error}</StatusBanner>
            </div>
          )}

          {resolved && (
            <ImportReviewPanel
              fileName={fileName}
              resolved={resolved}
              targets={targets}
              isSaving={isSaving}
              outcomes={outcomes}
              overrides={overrides}
              correct={correct}
              toggleTarget={toggleTarget}
              save={save}
            />
          )}
        </section>

        {/* ---------------- coverage ---------------- */}

        <ImportCoverageTable
          coverage={coverage}
          projectsError={projectsError}
          reloadProjects={reloadProjects}
          openHole={openHole}
        />
      </div>
    </div>
  );
}
