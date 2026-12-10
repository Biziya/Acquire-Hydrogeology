type AppInputProps = {
  value: string;
  type?: "text" | "number" | "date";
  readOnly?: boolean;
  disabled?: boolean;
  onChange?: (value: string) => void;
};

export function AppInput({
  value,
  type = "text",
  readOnly = false,
  disabled = false,
  onChange,
}: AppInputProps) {
  return (
    <input
      type={type}
      value={value}
      readOnly={readOnly}
      disabled={disabled}
      onChange={(event) => onChange?.(event.target.value)}
      className={`
        h-9 w-full rounded-md border px-2 text-right text-sm outline-none
        transition-all duration-150
        disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400
        ${
          readOnly
            ? "border-slate-300 bg-slate-100 text-slate-600"
            : "border-slate-300 bg-white text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        }
      `}
    />
  );
}
