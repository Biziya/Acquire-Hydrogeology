import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useInputReport } from "./useInputReport";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";

import { formatStoredDepth } from "#shared/utils/format.ts";
import { NumericInput } from "#shared/form/NumericInput.tsx";

import { PageActions } from "#shared/ui/PageActions.tsx";
import { PageStates } from "#shared/ui/PageStates.tsx";

import type { InputReportModel } from "./types";
import { useUnsavedChanges } from "#shared/hooks/useUnsavedChanges.ts";
import { InputReportAdditionalWork } from "./InputReportAdditionalWork";
import {
  InputReportDrillingSection,
  InputReportInvoiceSection,
  InputReportLoggingPhase4Section,
  InputReportWellcadSection,
} from "./InputReportSections";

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
          <InputReportWellcadSection renderNumberField={renderNumberField} />

          {/* Drilling --------------------------------------------------- */}
          <InputReportDrillingSection
            activeReport={activeReport}
            isReadOnly={isReadOnly}
            updateField={updateField}
            renderNumberField={renderNumberField}
          />

          {/* Additional work -------------------------------------------- */}
          <InputReportAdditionalWork
            additionalWork={additionalWork}
            isReadOnly={isReadOnly}
            addAdditionalWork={addAdditionalWork}
            updateAdditionalWork={updateAdditionalWork}
            removeAdditionalWork={removeAdditionalWork}
          />

          {/* Logging phase 4 -------------------------------------------- */}
          <InputReportLoggingPhase4Section
            activeReport={activeReport}
            isReadOnly={isReadOnly}
            updateField={updateField}
            renderNumberField={renderNumberField}
          />

          {/* Invoice ---------------------------------------------------- */}
          <InputReportInvoiceSection
            activeReport={activeReport}
            isReadOnly={isReadOnly}
            updateField={updateField}
            renderNumberField={renderNumberField}
          />
        </div>
      )}
    </div>
  );
}
