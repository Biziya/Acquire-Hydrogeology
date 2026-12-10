import { isLegacyWaterQuality, WATER_QUALITY_OPTIONS } from "#shared/utils/waterQuality.ts";

type Props = {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  className?: string;
};

/** The values stored in the API stay in English regardless of UI language. */
export function WaterQualitySelect({ value, disabled, onChange, className }: Props) {
  return (
    <select
      aria-label="Water Quality"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className={className ?? "h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800 disabled:bg-slate-50"}
    >
      <option value="">—</option>
      {isLegacyWaterQuality(value) && (
        <option value={value}>{value} (previous value)</option>
      )}
      {WATER_QUALITY_OPTIONS.map((option) => (
        <option key={option} value={option}>{option}</option>
      ))}
    </select>
  );
}
