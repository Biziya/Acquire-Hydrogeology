import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useReference } from "#shared/hooks/useReference.ts";
import { useSummary } from "#features/summary/hooks/useSummary.ts";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";
import {
  useMasterfileImport,
  TARGET_LABEL,
  type ImportTarget,
} from "../hooks/useMasterfileImport";

import { fetchGeneralInfo } from "#features/general-info/api.ts";
import { createEmptyGeneralInfo } from "#features/general-info/hooks/useGeneralInfo.ts";

import { Button } from "#shared/ui/Button.tsx";
import { StatusBanner, EmptyState } from "#shared/ui/StatusBanner.tsx";

import {
  buildHoleOptions,
  campaignNames,
  filterHoleOptions,
  holeFilterSummary,
  holeTypeNames,
  projectsWithHoles,
  usableFilter,
} from "#shared/utils/holeOptions.ts";

import { Pagination } from "#shared/ui/Pagination.tsx";
import {
  clampPage,
  DEFAULT_PAGE_SIZE,
  pageOf,
} from "#shared/utils/pagination.ts";

import type { MasterfileReference } from "../utils/masterfile/resolveMasterfile";
import type { SummaryReference } from "#features/summary/utils/summaryRow.ts";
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

/**
 * The hole type the list opens on.
 *
 * Falls back to every type when a project has none of these, so the
 * table is never mysteriously empty.
 */
const DEFAULT_HOLE_TYPE = "Technology";

/** The sheets the coverage table reports on. */
const COVERAGE = [
  { key: "generalInfo", label: "General Info" },
  { key: "tubing", label: "Tubing" },
  { key: "completion", label: "Completion" },
  { key: "inputReport", label: "Input Report" },
  { key: "logCompletion", label: "Log Completion" },
  { key: "caliper", label: "Caliper" },
] as const;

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

  /* ------------------------------------------------------------------ */
  /* The coverage list                                                   */
  /* ------------------------------------------------------------------ */

  const [projectFilter, setProjectFilter] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("");

  /*
   * Technology holes by default rather than everything.
   *
   * Reading six sheets for every hole of every project is a lot of
   * requests to fire before the user has said what they are looking
   * for, and these are the holes this page is mostly used for. "All
   * types" is one click away.
   */
  const [typeFilter, setTypeFilter] = useState(DEFAULT_HOLE_TYPE);
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);

  const allOptions = useMemo(() => buildHoleOptions(projects), [projects]);

  /*
   * The three filters cascade: the project decides which campaigns
   * exist, and the campaign decides which hole types do. Each list is
   * built from what the ones above it leave, so no combination can be
   * chosen that matches nothing.
   */
  const withinProject = useMemo(
    () => filterHoleOptions(allOptions, { projectId: projectFilter }),
    [allOptions, projectFilter],
  );

  const campaignChoices = useMemo(
    () => campaignNames(withinProject),
    [withinProject],
  );

  const effectiveCampaign = usableFilter(campaignFilter, campaignChoices);

  const typeChoices = useMemo(
    () =>
      holeTypeNames(
        filterHoleOptions(withinProject, { campaign: effectiveCampaign }),
      ),
    [withinProject, effectiveCampaign],
  );

  /*
   * A default that matches nothing would read as a broken page, so it
   * gives way to "all types" when the chosen project has no holes of
   * that type.
   */
  const effectiveTypeFilter = usableFilter(typeFilter, typeChoices);

  const scopedHoles = useMemo(
    () =>
      filterHoleOptions(allOptions, {
        projectId: projectFilter,
        campaign: effectiveCampaign,
        holeTypeName: effectiveTypeFilter,
      }),
    [allOptions, projectFilter, effectiveCampaign, effectiveTypeFilter],
  );

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  /*
   * Only the page being looked at is read. Each hole costs six
   * requests, so a campaign of ten thousand holes was sixty thousand
   * requests before a single row appeared.
   */
  const safePage = clampPage(page, scopedHoles.length, pageSize);

  const pageHoles = useMemo(
    () => pageOf(scopedHoles, safePage, pageSize),
    [scopedHoles, safePage, pageSize],
  );

  // A changed filter starts again at the first page.
  useEffect(() => {
    setPage(1);
  }, [projectFilter, effectiveCampaign, effectiveTypeFilter, onlyIncomplete]);

  const summaryReference: SummaryReference = useMemo(
    () => ({
      rigs,
      subcontractors,
      suppliers,
      screenMaterials,
      gravelSizes,
      clayPlugTypes,
      completionPhases,
      diameters,
      tubingSizes: reference.tubingSizes,
    }),
    [
      rigs,
      subcontractors,
      suppliers,
      screenMaterials,
      gravelSizes,
      clayPlugTypes,
      completionPhases,
      diameters,
      reference.tubingSizes,
    ],
  );

  /*
   * Coverage reuses the Summary's loader: it already reads the six
   * sheets per hole, five at a time, and caches what it has read. A
   * second loader doing the same job would only be a second place for
   * the concurrency and caching to go wrong.
   */
  const { rows, isLoading, progress } = useSummary(
    pageHoles,
    summaryReference,
  );

  const coverageRows = useMemo(() => {
    const visible = onlyIncomplete
      ? rows.filter((row) => Object.values(row.present).some((has) => !has))
      : rows;

    return visible;
  }, [rows, onlyIncomplete]);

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

  const holeByWellId = useMemo(() => {
    const map = new Map<string, { project: Project; hole: Drillhole }>();

    for (const option of allOptions) {
      map.set(option.hole.holeId, option);
    }

    return map;
  }, [allOptions]);

  const blockers = resolved?.issues.filter((i) => i.severity === "blocker") ?? [];
  const warnings = resolved?.issues.filter((i) => i.severity === "warning") ?? [];
  const notes = resolved?.issues.filter((i) => i.severity === "note") ?? [];

  const chosenCount = targets.filter((t) => t.selected && t.inFile).length;

  /** Still unmatched, after whatever the user has corrected. */
  const unresolvedCount =
    resolved?.issues.filter(
      (issue) => issue.severity === "warning" && issue.options,
    ).length ?? 0;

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
            <div className="mt-4 space-y-4">
              <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] p-4">
                <p className="text-[13px] text-[var(--color-ink)]">
                  <span className="font-semibold">{fileName}</span>
                  {resolved.hole ? (
                    <>
                      {" → "}
                      {resolved.hole.holeId}
                      <span className="text-[var(--color-ink-muted)]">
                        {" "}
                        ({resolved.project?.projectId})
                      </span>
                    </>
                  ) : (
                    <span className="text-[var(--color-ink-muted)]">
                      {" "}
                      — no matching drillhole
                    </span>
                  )}
                </p>
              </div>

              {/* Problems, worst first. */}
              {blockers.length > 0 && (
                <StatusBanner tone="error">
                  <span className="font-semibold">
                    <LocalizedText messageKey="ui.thisFileCannotBeImported" /></span>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {blockers.map((issue, index) => (
                      <li key={index}>{issue.message}</li>
                    ))}
                  </ul>
                </StatusBanner>
              )}

              {(warnings.length > 0 || notes.length > 0) && (
                <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--color-rule)] px-4 py-2">
                    <span className="text-[12px] font-semibold text-[var(--color-ink)]">
                      {unresolvedCount === 0
                        ? "Everything matched"
                        : `${unresolvedCount} value${unresolvedCount === 1 ? "" : "s"} to decide`}
                    </span>

                    <span className="text-[11px] text-[var(--color-ink-muted)]">
                      <LocalizedText messageKey="ui.correctionsApplyToThisImportOnly" /></span>
                  </div>

                  <ul className="max-h-[360px] divide-y divide-[var(--color-rule)] overflow-y-auto">
                    {[...warnings, ...notes].map((issue) => (
                      <li
                        key={issue.key}
                        className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 text-[12px]"
                      >
                        <span
                          className={`
                            shrink-0 rounded px-1.5 py-0.5 text-[10px]
                            font-semibold uppercase
                            ${
                              issue.corrected
                                ? "bg-emerald-100 text-emerald-800"
                                : issue.severity === "warning"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-600"
                            }
                          `}
                        >
                          {issue.corrected
                            ? "Set"
                            : issue.severity === "warning"
                              ? "Unmatched"
                              : "Check"}
                        </span>

                        <span className="min-w-[180px] flex-1">
                          <span className="font-medium text-[var(--color-ink)]">
                            {issue.sheet} · {issue.field}
                          </span>
                          <span className="block text-[var(--color-ink-muted)]">
                            {issue.message}
                          </span>
                        </span>

                        {/*
                          A field with candidates is corrected here
                          rather than by editing the workbook and
                          importing again.
                        */}
                        {issue.options && (
                          <select
                            value={
                              overrides[issue.key] ?? issue.resolvedId ?? ""
                            }
                            onChange={(event) =>
                              correct(issue.key, event.target.value)
                            }
                            disabled={isSaving}
                            className="
                              h-8 min-w-[200px] rounded-md border
                              border-[var(--color-rule)]
                              bg-[var(--color-sheet)] px-2 text-[12px]
                              text-[var(--color-ink)]
                              focus:border-[var(--color-accent)]
                            "
                          >
                            <option value=""><LocalizedText messageKey="ui.leaveEmpty" /></option>

                            {issue.options.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* What to write. */}
              {resolved.canImport && (
                <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
                  <div className="border-b border-[var(--color-rule)] px-4 py-2 text-[12px] font-semibold text-[var(--color-ink)]">
                    <LocalizedText messageKey="ui.whatToImport" /></div>

                  <ul className="divide-y divide-[var(--color-rule)]">
                    {targets.map((item) => (
                      <li
                        key={item.target}
                        className="flex items-center gap-3 px-4 py-2.5 text-[12px]"
                      >
                        <input
                          type="checkbox"
                          checked={item.selected}
                          disabled={!item.inFile || isSaving}
                          onChange={() => toggleTarget(item.target)}
                          className="h-4 w-4 accent-[var(--color-accent)] disabled:opacity-40"
                        />

                        <span className="flex-1 text-[var(--color-ink)]">
                          {TARGET_LABEL[item.target as ImportTarget]}
                        </span>

                        {!item.inFile ? (
                          <span className="text-[var(--color-ink-faint)]">
                            <LocalizedText messageKey="ui.notInThisFile" /></span>
                        ) : item.existing ? (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
                            <LocalizedText messageKey="ui.wouldOverwrite" /></span>
                        ) : (
                          <span className="text-[var(--color-ink-muted)]">
                            <LocalizedText messageKey="ui.new" /></span>
                        )}
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center justify-between gap-3 border-t border-[var(--color-rule)] px-4 py-3">
                    <p className="text-[11px] text-[var(--color-ink-muted)]">
                      <LocalizedText messageKey="ui.anythingAlreadyRecordedStartsUntickedTickIt" /></p>

                    <Button
                      onClick={() => void save()}
                      disabled={chosenCount === 0 || isSaving}
                    >
                      {isSaving
                        ? "Importing…"
                        : `Import ${chosenCount} sheet${chosenCount === 1 ? "" : "s"}`}
                    </Button>
                  </div>
                </div>
              )}

              {outcomes && (
                <StatusBanner
                  tone={outcomes.every((o) => o.ok) ? "success" : "error"}
                >
                  <ul className="space-y-0.5">
                    {outcomes.map((outcome) => (
                      <li key={outcome.target}>
                        {TARGET_LABEL[outcome.target]}:{" "}
                        {outcome.ok ? "imported" : `failed — ${outcome.message}`}
                      </li>
                    ))}
                  </ul>
                </StatusBanner>
              )}
            </div>
          )}
        </section>

        {/* ---------------- coverage ---------------- */}

        <section>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[13px] font-semibold text-[var(--color-ink)]">
              <LocalizedText messageKey="ui.drillholes" /></h2>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={projectFilter}
                onChange={(event) => setProjectFilter(event.target.value)}
                className="h-9 rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] px-2 text-sm text-[var(--color-ink)]"
              >
                <option value=""><LocalizedText messageKey="ui.allProjects" /></option>
                {projectsWithHoles(allOptions).map((project) => (
                  <option key={project.projectId} value={project.projectId}>
                    {project.projectId}
                  </option>
                ))}
              </select>

              <select
                value={effectiveCampaign}
                onChange={(event) => setCampaignFilter(event.target.value)}
                disabled={campaignChoices.length === 0}
                aria-label={t("ui.campaign")}
                className="h-9 rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] px-2 text-sm text-[var(--color-ink)] disabled:opacity-50"
              >
                <option value=""><LocalizedText messageKey="ui.allCampaigns" /></option>
                {campaignChoices.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={effectiveTypeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                disabled={typeChoices.length === 0}
                className="h-9 rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] px-2 text-sm text-[var(--color-ink)] disabled:opacity-50"
              >
                <option value=""><LocalizedText messageKey="ui.allTypes" /></option>
                {typeChoices.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-1.5 text-[12px] text-[var(--color-ink-muted)]">
                <input
                  type="checkbox"
                  checked={onlyIncomplete}
                  onChange={(event) => setOnlyIncomplete(event.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--color-accent)]"
                />
                Missing data only
              </label>
            </div>
          </div>

          {projectsError && (
            <StatusBanner
              tone="error"
              action={{ label: t("dynamic.referenceTryAgain"), onClick: reloadProjects }}
            >
              {projectsError}
            </StatusBanner>
          )}

          {isLoading && progress.total > 0 && (
            <StatusBanner tone="info">
              {t("dynamic.importChecking", { completed: progress.completed, total: progress.total })}
            </StatusBanner>
          )}

          {!isLoading && scopedHoles.length === 0 && (
            <EmptyState title={t("ui.noDrillholes")}>
              <LocalizedText messageKey="ui.nothingMatchesTheseFilters" /></EmptyState>
          )}

          {scopedHoles.length > 0 && (
            <div className="mb-3">
              <Pagination
                total={scopedHoles.length}
                page={safePage}
                pageSize={pageSize}
                onChangePage={setPage}
                onChangePageSize={(next) => {
                  setPageSize(next);
                  setPage(1);
                }}
                disabled={isLoading}
              />
            </div>
          )}

          {coverageRows.length > 0 && (
            <div className="overflow-auto rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr>
                    <th className="border-b border-[var(--color-rule)] px-3 py-2 text-left font-semibold text-[var(--color-ink-muted)]">
                      <LocalizedText messageKey="ui.hole" /></th>
                    <th className="border-b border-[var(--color-rule)] px-3 py-2 text-left font-semibold text-[var(--color-ink-muted)]">
                      <LocalizedText messageKey="sheet.project" /></th>
                    <th className="border-b border-[var(--color-rule)] px-3 py-2 text-left font-semibold text-[var(--color-ink-muted)]">
                      <LocalizedText messageKey="ui.type" /></th>

                    {COVERAGE.map((column) => (
                      <th
                        key={column.key}
                        className="border-b border-[var(--color-rule)] px-3 py-2 text-center font-semibold text-[var(--color-ink-muted)]"
                      >
                        {column.label}
                      </th>
                    ))}

                    <th className="border-b border-[var(--color-rule)] px-3 py-2 text-left font-semibold text-[var(--color-ink-muted)]">
                      <LocalizedText messageKey="ui.missing" /></th>
                  </tr>
                </thead>

                <tbody>
                  {coverageRows.map((row) => {
                    const missing = COVERAGE.filter(
                      (column) => !row.present[column.key],
                    );

                    const target = holeByWellId.get(row.wellId);

                    return (
                      <tr
                        key={row.wellId}
                        className="hover:bg-[var(--color-accent-soft)]"
                      >
                        <td className="border-b border-[var(--color-rule)] px-3 py-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              target &&
                              void openHole(target.project, target.hole)
                            }
                            className="font-semibold text-[var(--color-accent)] hover:underline"
                          >
                            {row.wellId}
                          </button>
                        </td>

                        <td className="border-b border-[var(--color-rule)] px-3 py-1.5 text-[var(--color-ink-muted)]">
                          {row.projectId}
                        </td>

                        <td className="border-b border-[var(--color-rule)] px-3 py-1.5 text-[var(--color-ink-muted)]">
                          {row.type ?? "-"}
                        </td>

                        {COVERAGE.map((column) => (
                          <td
                            key={column.key}
                            className="border-b border-[var(--color-rule)] px-3 py-1.5 text-center"
                          >
                            {row.present[column.key] ? (
                              <span
                                title={`${column.label} recorded`}
                                className="text-emerald-600"
                              >
                                ●
                              </span>
                            ) : (
                              <span
                                title={`${column.label} not entered`}
                                className="text-[var(--color-ink-faint)]"
                              >
                                ○
                              </span>
                            )}
                          </td>
                        ))}

                        <td className="border-b border-[var(--color-rule)] px-3 py-1.5 text-[var(--color-ink-muted)]">
                          {missing.length === 0
                            ? "—"
                            : missing.map((m) => m.label).join(", ")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {scopedHoles.length > 0 && (
            <p className="mt-2 text-[11px] text-[var(--color-ink-faint)]">
              {holeFilterSummary(scopedHoles.length)}{" "}
              {/*
                "Missing data only" hides rows from the page that has
                already been read; it does not search the pages behind
                it, which would mean reading everything.
              */}
              {t("dynamic.importShowing", { shown: coverageRows.length, read: rows.length })}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
