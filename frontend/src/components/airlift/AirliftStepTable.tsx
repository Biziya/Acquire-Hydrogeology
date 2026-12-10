import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { NumberField, TextField, TimeField } from "./AirliftFields";
import { WaterQualitySelect } from "#shared/form/WaterQualitySelect.tsx";
import { AIRLIFT_FLOW_LABELS } from "../../utils/airliftFlowLabels";

import {
  calculateStepVolumeL,
  formatAirliftNumber,
  resolveEndTime,
} from "../../utils/airliftCalculations";

import { calculateStepDurationMinutes } from "../../utils/airliftDuration";

import type { AirliftStep, AirliftTotals } from "../../types/airlift.types";

const GRID =
  "grid grid-cols-[90px_124px_86px_90px_90px_130px_130px_110px_90px_110px_110px_minmax(120px,1fr)_90px_minmax(140px,1.2fr)_40px] items-center gap-2 px-3";

type Props = {
  steps: AirliftStep[];
  isReadOnly: boolean;
  totals: AirliftTotals;
  onUpdateStep: (stepId: string, patch: Partial<AirliftStep>) => void;
  onAddStep: (kind: AirliftStep["kind"]) => void;
  onRemoveStep: (stepId: string) => void;
};

export function AirliftStepTable({
  steps,
  isReadOnly,
  totals,
  onUpdateStep,
  onAddStep,
  onRemoveStep,
}: Props) {
  const { t, locale } = useTranslation();
  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            <LocalizedText messageKey="ui.developmentSteps" /></h2>
          <p className="text-sm text-slate-500">
            <LocalizedText messageKey="ui.theEndHourOfARowIs" /></p>
        </div>

        <div className={`flex gap-2 ${isReadOnly ? "hidden" : ""}`}>
          <button
            onClick={() => onAddStep("start")}
            className="h-9 rounded-lg bg-slate-900 px-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <LocalizedText messageKey="ui.addStart" /></button>

          <button
            onClick={() => onAddStep("stop")}
            className="h-9 rounded-lg bg-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-300"
          >
            <LocalizedText messageKey="ui.addStop" /></button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[1770px]">
          <div
            className={`${GRID} border-b border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-600`}
          >
            <span />
            <span><LocalizedText messageKey="sheet.from" /></span>
            <span><LocalizedText messageKey="sheet.to" /></span>
            <span className="text-right"><LocalizedText messageKey="ui.pressureBar" /></span>
            <span className="text-right"><LocalizedText messageKey="ui.timeMin" /></span>
            <span className="text-right">{AIRLIFT_FLOW_LABELS[locale].water}</span>
            <span className="text-right">{AIRLIFT_FLOW_LABELS[locale].air}</span>
            <span className="text-right"><LocalizedText messageKey="ui.volumeL2" /></span>
            <span className="text-right">pH</span>
            <span className="text-right">EC (mS/cm)</span>
            <span className="text-right">Temperature (°C)</span>
            <span><LocalizedText messageKey="ui.qualityOfWater" /></span>
            <span><LocalizedText messageKey="ui.nSample2" /></span>
            <span><LocalizedText messageKey="ui.observations" /></span>
            <span />
          </div>

          {steps.map((step, index) => {
            const duration = calculateStepDurationMinutes(steps, index);
            const volume = calculateStepVolumeL({ ...step, timeMinutes: duration });

            return (
              <div
                key={step.id}
                className={`${GRID} border-b border-slate-100 py-1.5 ${
                  step.kind === "stop" ? "bg-slate-50/70" : ""
                }`}
              >
                <span
                  className={`text-sm font-semibold ${
                    step.kind === "start" ? "text-slate-800" : "text-slate-500"
                  }`}
                >
                  {step.label}
                </span>

                <TimeField
                  disabled={isReadOnly}
                  value={step.fromTime}
                  onChange={(value) =>
                    onUpdateStep(step.id, { fromTime: value })
                  }
                />

                <span className="text-sm text-slate-500 tabular-nums">
                  {resolveEndTime(steps, index) || "—"}
                </span>

                <NumberField
                  disabled={isReadOnly}
                  value={step.pressureBar}
                  onChange={(value) =>
                    onUpdateStep(step.id, { pressureBar: value })
                  }
                />

                <span
                  className="pr-2 text-right text-sm text-slate-700 tabular-nums"
                  title="Calculated from the start time and the next row's start time"
                >
                  {duration === null ? "—" : formatAirliftNumber(duration, 0)}
                </span>

                <NumberField
                  disabled={isReadOnly}
                  value={step.flowRateM3h}
                  onChange={(value) =>
                    onUpdateStep(step.id, { flowRateM3h: value })
                  }
                />

                <NumberField
                  disabled={isReadOnly}
                  value={step.airFlowRateM3h ?? null}
                  min={0}
                  onChange={(value) =>
                    onUpdateStep(step.id, { airFlowRateM3h: value })
                  }
                />

                <span className="pr-2 text-right text-sm font-medium text-slate-800 tabular-nums">
                  {volume === null ? "—" : formatAirliftNumber(volume, 0)}
                </span>

                <NumberField
                  disabled={isReadOnly}
                  value={step.ph ?? null}
                  fractionDigits={3}
                  onChange={(value) => onUpdateStep(step.id, { ph: value })}
                />

                <NumberField
                  disabled={isReadOnly}
                  value={step.ecMsCm ?? null}
                  fractionDigits={3}
                  onChange={(value) => onUpdateStep(step.id, { ecMsCm: value })}
                />

                <NumberField
                  disabled={isReadOnly}
                  value={step.temperatureC ?? null}
                  fractionDigits={3}
                  onChange={(value) => onUpdateStep(step.id, { temperatureC: value })}
                />

                <WaterQualitySelect
                  disabled={isReadOnly}
                  value={step.waterQuality}
                  onChange={(value) =>
                    onUpdateStep(step.id, { waterQuality: value })
                  }
                />

                <TextField
                  disabled={isReadOnly}
                  maxLength={100}
                  value={step.sampleNumber}
                  onChange={(value) =>
                    onUpdateStep(step.id, { sampleNumber: value })
                  }
                />

                <TextField
                  disabled={isReadOnly}
                  maxLength={1000}
                  value={step.observation}
                  onChange={(value) =>
                    onUpdateStep(step.id, { observation: value })
                  }
                />

                {isReadOnly ? (
                  <span />
                ) : (
                  <button
                    onClick={() => onRemoveStep(step.id)}
                    title={t("ui.removeRow")}
                    className="h-7 w-7 rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}

          <div
            className={`${GRID} bg-slate-100 py-3 text-sm font-semibold text-slate-900`}
          >
            <span><LocalizedText messageKey="ui.total" /></span>
            <span />
            <span />
            <span />
            <span className="text-right tabular-nums">
              {formatAirliftNumber(totals.totalTimeMinutes, 0)}
            </span>
            <span />
            <span />
            <span className="pr-2 text-right tabular-nums">
              {formatAirliftNumber(totals.totalVolumeL, 0)}
            </span>
            <span className="col-span-7 text-slate-600">
              {formatAirliftNumber(totals.totalTimeHours, 2)} hours of
              development
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
