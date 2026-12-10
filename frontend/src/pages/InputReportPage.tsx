import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useInputReport } from "../hooks/useInputReport";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";

import {
  formatHours,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "#features/log-completion/utils/completionCalculations.ts";

import {
  formatDate,
  formatDateTime,
  formatStoredDepth,
  toDateInputValue,
} from "#shared/utils/format.ts";
import { NumericInput } from "#shared/form/NumericInput.tsx";
import { WaterQualitySelect } from "#shared/form/WaterQualitySelect.tsx";

import { PageActions } from "#shared/ui/PageActions.tsx";
import { PageStates } from "#shared/ui/PageStates.tsx";

import type { InputReportModel } from "../types/inputReport.types";
import { useUnsavedChanges } from "#shared/hooks/useUnsavedChanges.ts";

/**
 * The depths read off the logging run, which the reports compare
 * against. Every label carries its unit: these five were the only
 * depth fields on the page without one, while Final depth (m) and
 * Deviation screen (m) beside them had it (TC-INP-202).
 */
const WELLCAD_FIELDS: { key: keyof InputReportModel; label: string }[] = [
  { key: "cementPlugTopM", label: "Cement plug top (m)" },
  { key: "clayPlugTopM", label: "Clay plug top (m)" },
  { key: "gravelTopM", label: "Gravel top (m)" },
  { key: "topScreenRealisedM", label: "Top screen realised - logging (m)" },
  {
    key: "bottomScreenRealisedM",
    label: "Bottom screen realised - logging (m)",
  },
];

const DENSITY_FIELDS: { key: keyof InputReportModel; label: string }[] = [
  { key: "cementPlugDensity", label: "Cement plug density" },
  { key: "gelCementDensity", label: "Gel cement density" },
  { key: "headCementDensity", label: "Head cement density" },
];

const INVOICE_FLAGS: { key: keyof InputReportModel; label: string }[] = [
  { key: "refusalOrPenaltyCriteria", label: "Refusal or penalty criteria" },
  {
    key: "penaltyLateDailyReport",
    label: "Penalties for daily report not delivered within 24h",
  },
  {
    key: "refusalPoorSetting",
    label:
      "Refusal of well for poor gravel pack, clay plug and cementation setting (>5m)",
  },
];

export function InputReportPage() {
  const project = useSelectedHoleStore((state) => state.project);
  const hole = useSelectedHoleStore((state) => state.hole);

  const {
    activeReport,
    additionalWork,

    isEditing,
    isLoading,
    isSaving,
    isWellcadPrefilling,
    isMissing,
    error,

    startEditing,
    startNewReport,
    cancelEditing,
    saveEditing,

    updateField,


    updateAdditionalWork,
    addAdditionalWork,
    removeAdditionalWork,
  } = useInputReport(hole?.holeId);

  /*
   * Edits were discarded silently when another sidebar item was
   * clicked. (TC-INP-708)
   */
  useUnsavedChanges({
    isDirty: isEditing,
    message:
      "The input report has unsaved changes. Leave the page and lose them?",
  });

  const isReadOnly = !isEditing;

  /**
   * `max` guards the database's numeric(9,3) columns. A final depth of
   * 1,000,000 was accepted on screen and came back as "Arithmetic
   * overflow error converting numeric to data type numeric"
   * (TC-INP-709).
   */
  const NUMERIC_MAX = 999999.999;

  function renderNumberField(
    key: keyof InputReportModel,
    label: string,
    bounds: { min?: number; max?: number } = {},
  ) {
    const value = activeReport?.[key] as number | null | undefined;

    return (
      <div key={String(key)}>
        <label className="text-xs font-medium text-[var(--color-ink-muted)]">
          {label}
        </label>

        {isReadOnly ? (
          <p className="mt-1 text-sm font-semibold tabular text-[var(--color-ink)]">
            {/*
              The database keeps 3 decimals. Rounding to 2 turned a
              stored 132.345 into "132.34" here and on the Completion
              and Final reports (TC-INP-205, TC-CR-402).
            */}
            {formatStoredDepth(value ?? null)}
          </p>
        ) : (
          <NumericInput
            // Depths are never negative (TC-INP-204).
            min={bounds.min ?? 0}
            max={bounds.max ?? NUMERIC_MAX}
            value={value ?? null}
            aria-label={label}
            onChange={(next) =>
              updateField(key, next as InputReportModel[typeof key])
            }
            className="mt-1 w-full rounded-lg border border-[var(--color-rule)] px-3 py-2 text-sm tabular"
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-5">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900"><LocalizedText messageKey="ui.inputReport" /></h1>
          <p className="text-sm text-slate-500">
            Logging depths, drilling summary and invoice criteria
            {hole ? ` · ${hole.holeId}` : ""}
            {project ? ` · ${project.projectId}` : ""}
          </p>
        </div>

        <PageActions
          canEdit={Boolean(activeReport) && !isEditing}
          isEditing={isEditing}
          isSaving={isSaving}
          canSave={!isWellcadPrefilling}
          onEdit={startEditing}
          onCancel={cancelEditing}
          onSave={() => {
            void saveEditing().catch(() => {
              // Surfaced through the hook's error state.
            });
          }}
        />
      </div>

      {isWellcadPrefilling && (
        <p role="status" className="mb-3 text-xs text-slate-600">
          Loading previously saved WellCAD depths into the new Input Report…
        </p>
      )}

      <PageStates
        hasHole={Boolean(hole)}
        isLoading={isLoading}
        error={error}
        isMissing={isMissing && !isEditing}
        missingTitle={`No input report for ${hole?.holeId ?? ""} yet`}
        onStartNew={startNewReport}
        subject="input report"
      />

      {activeReport && (
        <div className="space-y-5">
          {/* WellCAD ---------------------------------------------------- */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-base font-semibold text-slate-900">
              <LocalizedText messageKey="ui.wellcad" /></h2>
            <p className="mb-4 text-xs text-slate-500">
              <LocalizedText messageKey="ui.depthsFromGroundReadOffTheLogging" /></p>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {WELLCAD_FIELDS.map((field) =>
                renderNumberField(field.key, field.label),
              )}
            </div>
          </section>

          {/* Drilling --------------------------------------------------- */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              <LocalizedText messageKey="nav.drilling" /></h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="text-xs font-medium text-slate-500">
                  <LocalizedText messageKey="sheet.startDateTime" /></label>

                {isReadOnly ? (
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {formatDateTime(activeReport.drillingStartDateTime)}
                  </p>
                ) : (
                  <input
                    type="datetime-local"
                    value={toDateTimeLocalValue(
                      activeReport.drillingStartDateTime,
                    )}
                    onChange={(event) =>
                      updateField(
                        "drillingStartDateTime",
                        fromDateTimeLocalValue(event.target.value),
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500">
                  <LocalizedText messageKey="sheet.endDateTime" /></label>

                {isReadOnly ? (
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {formatDateTime(activeReport.drillingEndDateTime)}
                  </p>
                ) : (
                  <input
                    type="datetime-local"
                    value={toDateTimeLocalValue(
                      activeReport.drillingEndDateTime,
                    )}
                    onChange={(event) =>
                      updateField(
                        "drillingEndDateTime",
                        fromDateTimeLocalValue(event.target.value),
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                )}
              </div>

              {renderNumberField("finalDepthM", "Final depth (m)")}

              {DENSITY_FIELDS.map((field) =>
                renderNumberField(field.key, field.label),
              )}

              {renderNumberField(
                "circulationVolumeM3",
                "Circulation volume (m3)",
              )}

              <div>
                <label className="text-xs font-medium text-slate-500">
                  <LocalizedText messageKey="ui.waterQualityAfterCirculation" /></label>

                {isReadOnly ? (
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {activeReport.waterQualityAfterCirculation || "-"}
                  </p>
                ) : (
                  <WaterQualitySelect
                    value={activeReport.waterQualityAfterCirculation}
                    onChange={(value) =>
                      updateField("waterQualityAfterCirculation", value)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                )}
              </div>
            </div>
          </section>

          {/* Additional work -------------------------------------------- */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                <LocalizedText messageKey="ui.additionalWorkRequestedByTheCustomer" /></h2>

              {!isReadOnly && (
                <button
                  onClick={addAdditionalWork}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <LocalizedText messageKey="ui.addTask" /></button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                    <th className="py-2 font-medium"><LocalizedText messageKey="ui.task" /></th>
                    <th className="py-2 font-medium"><LocalizedText messageKey="sheet.start" /></th>
                    <th className="py-2 font-medium"><LocalizedText messageKey="sheet.end" /></th>
                    <th className="py-2 font-medium"><LocalizedText messageKey="sheet.durationHours" /></th>
                    {!isReadOnly && <th className="py-2" />}
                  </tr>
                </thead>

                <tbody>
                  {additionalWork.length === 0 && (
                    <tr>
                      <td
                        colSpan={isReadOnly ? 4 : 5}
                        className="py-6 text-center text-xs text-slate-400"
                      >
                        <LocalizedText messageKey="ui.noAdditionalWorkRecorded" /></td>
                    </tr>
                  )}

                  {additionalWork.map((work) => {
                    const durationHours =
                      work.startDateTime && work.endDateTime
                        ? (new Date(work.endDateTime).getTime() -
                            new Date(work.startDateTime).getTime()) /
                          3600000
                        : null;

                    return (
                      <tr key={work.id} className="border-b border-slate-100">
                        <td className="py-1.5 pr-2">
                          {isReadOnly ? (
                            work.task || "-"
                          ) : (
                            <input
                              type="text"
                              /* The column holds 500 (TC-INP-506). */
                              maxLength={500}
                              value={work.task}
                              onChange={(event) =>
                                updateAdditionalWork(
                                  work.id,
                                  "task",
                                  event.target.value,
                                )
                              }
                              className="w-64 rounded border border-slate-300 px-2 py-1 text-xs"
                            />
                          )}
                        </td>

                        {(["startDateTime", "endDateTime"] as const).map(
                          (key) => (
                            <td key={key} className="py-1.5 pr-2">
                              {isReadOnly ? (
                                formatDateTime(work[key])
                              ) : (
                                <input
                                  type="datetime-local"
                                  value={toDateTimeLocalValue(work[key])}
                                  onChange={(event) =>
                                    updateAdditionalWork(
                                      work.id,
                                      key,
                                      fromDateTimeLocalValue(
                                        event.target.value,
                                      ),
                                    )
                                  }
                                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                                />
                              )}
                            </td>
                          ),
                        )}

                        <td className="py-1.5 pr-2 text-slate-500">
                          {formatHours(durationHours)}
                        </td>

                        {!isReadOnly && (
                          <td className="py-1.5 text-right">
                            <button
                              onClick={() => removeAdditionalWork(work.id)}
                              className="text-xs text-red-600 hover:underline"
                            >
                              <LocalizedText messageKey="ui.remove" /></button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Logging phase 4 -------------------------------------------- */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-base font-semibold text-slate-900">
              <LocalizedText messageKey="ui.loggingPhase4" /></h2>
            <p className="mb-4 text-xs text-slate-500">
              <LocalizedText messageKey="ui.theGeophysicalRunMadeAfterCompletionThese" /></p>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-xs font-medium text-[var(--color-ink-muted)]">
                  <LocalizedText messageKey="sheet.date" /></label>

                {isReadOnly ? (
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {formatDate(activeReport.loggingPhase4Date)}
                  </p>
                ) : (
                  <input
                    type="date"
                    /*
                     * Same trimming the acceptance date needs: the API
                     * returns a time part that <input type="date">
                     * rejects outright (TC-INP-602).
                     */
                    value={toDateInputValue(activeReport.loggingPhase4Date)}
                    onChange={(event) =>
                      updateField(
                        "loggingPhase4Date",
                        event.target.value || null,
                      )
                    }
                    className="
                      mt-1 h-10 w-full rounded-lg border border-slate-300
                      bg-white px-3 text-sm text-slate-900 outline-none
                      transition focus:border-blue-500
                      focus:ring-2 focus:ring-blue-100
                    "
                  />
                )}
              </div>

              {/*
                SPR and DLL3 are resistivity curves, so unlike every
                depth on this sheet they may legitimately read low; the
                usual zero floor still holds, but no upper bound is
                implied by a depth.
              */}
              {renderNumberField("loggingPhase4Spr", "SPR")}
              {renderNumberField("loggingPhase4Dll3", "DLL3")}
            </div>
          </section>

          {/* Invoice ---------------------------------------------------- */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              <LocalizedText messageKey="ui.invoice" /></h2>

            <div className="space-y-3">
              {INVOICE_FLAGS.map((flag) => (
                <label
                  key={String(flag.key)}
                  className="flex items-start gap-3 text-sm text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(activeReport[flag.key])}
                    disabled={isReadOnly}
                    onChange={(event) =>
                      updateField(
                        flag.key,
                        event.target
                          .checked as InputReportModel[typeof flag.key],
                      )
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300"
                  />
                  <span>{flag.label}</span>
                </label>
              ))}
            </div>

            <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
              {renderNumberField("supplyOfCementTon", "Supply of cement (ton)")}

              <div>
                <label className="text-xs font-medium text-slate-500">
                  <LocalizedText messageKey="ui.acceptanceDate" /></label>

                {isReadOnly ? (
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {formatDate(activeReport.acceptanceDate)}
                  </p>
                ) : (
                  <input
                    type="date"
                    /*
                     * The API returns the date with a time part, which
                     * <input type="date"> rejects outright, so the box
                     * showed empty after saving (TC-INP-602).
                     */
                    value={toDateInputValue(activeReport.acceptanceDate)}
                    onChange={(event) =>
                      updateField("acceptanceDate", event.target.value || null)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                )}
              </div>

              {renderNumberField("deviationScreenM", "Deviation screen (m)")}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
