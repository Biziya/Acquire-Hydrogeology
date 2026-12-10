import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
type AppSelectOption = {
  id: string;
  label: string;
};

type AppSelectProps = {
  value: string;
  options: AppSelectOption[];
  loading?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  onChange: (value: string) => void;
};

export function AppSelect({
  value,
  options,
  loading = false,
  disabled = false,
  invalid = false,
  placeholder = "Select...",
  onChange,
}: AppSelectProps) {
  return (
    <select
      value={value}
      disabled={disabled || loading}
      aria-invalid={invalid || undefined}
      onChange={(event) => onChange(event.target.value)}
      className={`
    h-9 w-full rounded-md border bg-white px-2
    text-right text-sm text-slate-900 outline-none
    transition-all duration-150 focus:ring-2
    disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400
    ${
      invalid
        ? "border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-red-100"
        : "border-slate-300 focus:border-blue-500 focus:ring-blue-200"
    }
  `}
    >
      {loading ? (
        <option value=""><LocalizedText messageKey="ui.loading" /></option>
      ) : (
        <>
          <option value="">{placeholder}</option>

          {options.map((option) => (
            <option key={option.id} value={option.id} className="text-right">
              {option.label}
            </option>
          ))}
        </>
      )}
    </select>
  );
}
