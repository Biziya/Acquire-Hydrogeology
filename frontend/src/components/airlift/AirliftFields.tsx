import { useEffect, useRef, useState } from "react";

const BASE_INPUT_CLASS = `
  h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800
  outline-none transition
  focus:border-blue-500 focus:ring-2 focus:ring-blue-100
  disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-600
`;

export function FieldLabel({
  label,
  unit,
  children,
}: {
  label: string;
  unit?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-semibold text-slate-500">
        {label}
        {unit && <span className="font-medium text-slate-400">{unit}</span>}
      </span>
      {children}
    </label>
  );
}

export function TextField({
  value,
  placeholder,
  disabled,
  maxLength,
  onChange,
}: {
  value: string;
  placeholder?: string;
  disabled?: boolean;
  /** Matches the database column, so a long entry is stopped here
      rather than by a truncation error on save (TC-AIR-410). */
  maxLength?: number;
  onChange: (value: string) => void;
}) {
  return (
    <input
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      maxLength={maxLength}
      onChange={(event) => onChange(event.target.value)}
      className={BASE_INPUT_CLASS}
    />
  );
}

function format(value: number | null, fractionDigits: number): string {
  if (value === null || !Number.isFinite(value)) {
    return "";
  }

  return String(Number(value.toFixed(fractionDigits)));
}

export function NumberField({
  value,
  fractionDigits = 2,
  align = "right",
  placeholder,
  disabled,
  min,
  max,
  onChange,
}: {
  value: number | null;
  fractionDigits?: number;
  align?: "left" | "right";
  placeholder?: string;
  disabled?: boolean;
  /** Mirrors the database CHECK constraints (TC-AIR-409). */
  min?: number;
  max?: number;
  onChange: (value: number | null) => void;
}) {
  const [draft, setDraft] = useState(() => format(value, fractionDigits));
  const isFocusedRef = useRef(false);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setDraft(format(value, fractionDigits));
    }
  }, [value, fractionDigits]);

  function commit(rawValue: string) {
    const trimmed = rawValue.trim();

    if (trimmed === "") {
      onChange(null);
      return;
    }

    const parsed = Number(trimmed);

    if (!Number.isFinite(parsed)) {
      setDraft(format(value, fractionDigits));
      return;
    }

    /*
     * Out-of-range entries are rolled back to the stored value instead
     * of being accepted and then rejected by SQL Server. A time of -5
     * minutes came back as a CK_HG_AirliftStep_TimeMinutes violation
     * (TC-AIR-409).
     */
    if (
      (min !== undefined && parsed < min) ||
      (max !== undefined && parsed > max)
    ) {
      setDraft(format(value, fractionDigits));
      return;
    }

    onChange(parsed);
  }

  return (
    <input
      value={draft}
      inputMode="decimal"
      placeholder={placeholder}
      disabled={disabled}
      onFocus={(event) => {
        isFocusedRef.current = true;
        event.target.select();
      }}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={(event) => {
        isFocusedRef.current = false;
        commit(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      }}
      className={`${BASE_INPUT_CLASS} tabular-nums ${
        align === "right" ? "text-right" : ""
      }`}
    />
  );
}

export function TimeField({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <input
      type="time"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className={`${BASE_INPUT_CLASS} tabular-nums`}
    />
  );
}

export function CheckboxField({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-slate-300 accent-slate-900"
      />
      {label}
    </label>
  );
}
