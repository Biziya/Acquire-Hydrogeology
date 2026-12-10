import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { CaliperNumberCell } from "./CaliperNumberCell";
import { formatNumber } from "../../utils/caliperCalculations";

import type {
  CaliperParameters,
  CaliperSummary,
} from "../../types/caliper.types";

type Props = {
  parameters: CaliperParameters;
  summary: CaliperSummary;
  onUpdateParameter: (
    field: keyof CaliperParameters,
    value: number | null,
  ) => void;
};

export function CaliperSummaryCard({
  parameters,
  summary,
  onUpdateParameter,
}: Props) {
  const { t } = useTranslation();
  return (
    <div className="mb-5 grid gap-4 lg:grid-cols-[1fr_1.6fr]">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900"><LocalizedText messageKey="ui.inputs" /></h2>
        <p className="mt-1 text-sm text-slate-500">
          <LocalizedText messageKey="ui.prefilledFromTheSelectedHoleAndThe" /></p>

        <div className="mt-4 space-y-3">
          <ParameterField
            label={t("ui.bitReamingDiameter")}
            unit="mm"
            value={parameters.bitDiameterMm}
            onCommit={(value) => onUpdateParameter("bitDiameterMm", value)}
          />

          <ParameterField
            label={t("sheet.finalDepth")}
            unit="m"
            value={parameters.finalDepthM}
            onCommit={(value) => onUpdateParameter("finalDepthM", value)}
          />

          <ParameterField
            label={t("ui.totalCasingVolume")}
            unit="l"
            value={parameters.casingVolumeL}
            onCommit={(value) => onUpdateParameter("casingVolumeL", value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <VolumeTile
          label={t("ui.totalTheoreticalVolume")}
          value={summary.totalTheoreticalVolumeL}
          tone="slate"
          note="π × (diameter / 2)² × final depth"
        />

        <VolumeTile
          label={t("ui.totalBoreholeVolume")}
          value={summary.totalBoreholeVolumeL}
          tone="blue"
          note="Largest cumulative value in the table"
        />

        <VolumeTile
          label={t("ui.totalCasingVolume")}
          value={summary.totalCasingVolumeL}
          tone="slate"
          note="From the completion instruction"
        />

        <VolumeTile
          label={t("ui.totalAnnularVolume")}
          value={summary.totalAnnularVolumeL}
          tone="green"
          note="Borehole volume − casing volume"
        />
      </div>
    </div>
  );
}

function ParameterField({
  label,
  unit,
  value,
  onCommit,
}: {
  label: string;
  unit: string;
  value: number | null;
  onCommit: (value: number | null) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-slate-700">{label}</span>

      <span className="flex w-36 items-center gap-1 rounded-lg border border-slate-300 px-2">
        <CaliperNumberCell
          value={value}
          fractionDigits={3}
          onCommit={onCommit}
        />
        <span className="text-xs text-slate-500">{unit}</span>
      </span>
    </label>
  );
}

const TONE_CLASSES = {
  slate: "border-slate-200 bg-white text-slate-900",
  blue: "border-blue-200 bg-blue-50 text-blue-900",
  green: "border-green-200 bg-green-50 text-green-900",
} as const;

function VolumeTile({
  label,
  value,
  tone,
  note,
}: {
  label: string;
  value: number | null;
  tone: keyof typeof TONE_CLASSES;
  note: string;
}) {
  return (
    <div className={`rounded-xl border p-4 shadow-sm ${TONE_CLASSES[tone]}`}>
      <p className="text-sm font-medium opacity-80">{label}</p>

      <p className="mt-2 text-2xl font-bold tabular-nums">
        {value === null ? "—" : formatNumber(value, 2)}
        {value !== null && (
          <span className="ml-1 text-base font-semibold opacity-70">l</span>
        )}
      </p>

      <p className="mt-1 text-xs opacity-70">{note}</p>
    </div>
  );
}
