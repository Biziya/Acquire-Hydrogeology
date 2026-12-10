import { useEffect, useRef, useState } from "react";

type Props = {
  value: number | null;
  fractionDigits: number;
  isFilled?: boolean;
  isEdited?: boolean;
  title?: string;
  onCommit: (value: number | null) => void;
};

function format(value: number | null, fractionDigits: number): string {
  if (value === null || !Number.isFinite(value)) {
    return "";
  }

  // Trailing zeros are noise while typing, so only pad when it helps reading.
  return String(Number(value.toFixed(fractionDigits)));
}

export function CaliperNumberCell({
  value,
  fractionDigits,
  isFilled,
  isEdited,
  title,
  onCommit,
}: Props) {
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
      onCommit(null);
      return;
    }

    const parsed = Number(trimmed);

    if (!Number.isFinite(parsed)) {
      setDraft(format(value, fractionDigits));
      return;
    }

    onCommit(parsed);
  }

  return (
    <input
      value={draft}
      inputMode="decimal"
      title={title}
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

        if (event.key === "Escape") {
          setDraft(format(value, fractionDigits));
          event.currentTarget.blur();
        }
      }}
      className={`
        h-7 w-full rounded border px-2 text-right text-sm tabular-nums outline-none transition
        focus:border-blue-500 focus:ring-2 focus:ring-blue-100
        ${
          isFilled
            ? "border-amber-300 bg-amber-50 text-amber-900"
            : isEdited
              ? "border-blue-300 bg-blue-50 text-blue-900"
              : "border-transparent bg-transparent text-slate-800 hover:border-slate-300"
        }
      `}
    />
  );
}
