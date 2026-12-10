import type { ReactElement } from "react";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";

import {
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "#features/log-completion/utils/completionCalculations.ts";

import {
  formatDate,
  formatDateTime,
  toDateInputValue,
} from "#shared/utils/format.ts";
import { WaterQualitySelect } from "#shared/form/WaterQualitySelect.tsx";

import { DENSITY_FIELDS, INVOICE_FLAGS, WELLCAD_FIELDS } from "./inputReportFields";
import type { InputReportModel } from "./types";

export type UpdateInputReportField = <K extends keyof InputReportModel>(
  key: K,
  value: InputReportModel[K],
) => void;

export type RenderNumberField = (
  key: keyof InputReportModel,
  label: string,
  bounds?: { min?: number; max?: number },
) => ReactElement;

type SectionProps = {
  activeReport: InputReportModel;
  isReadOnly: boolean;
  updateField: UpdateInputReportField;
  renderNumberField: RenderNumberField;
};

/** WellCAD: depths read off the logging run. */
export function InputReportWellcadSection({
  renderNumberField,
}: Pick<SectionProps, "renderNumberField">) {
  return (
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
  );
}

/** Drilling: dates, final depth, densities, circulation. */
export function InputReportDrillingSection({
  activeReport,
  isReadOnly,
  updateField,
  renderNumberField,
}: SectionProps) {
  return (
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
  );
}

/** Logging phase 4: the geophysical run made after completion. */
export function InputReportLoggingPhase4Section({
  activeReport,
  isReadOnly,
  updateField,
  renderNumberField,
}: SectionProps) {
  return (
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
  );
}

/** Invoice: penalty and refusal flags, cement supply, acceptance. */
export function InputReportInvoiceSection({
  activeReport,
  isReadOnly,
  updateField,
  renderNumberField,
}: SectionProps) {
  return (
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
  );
}
