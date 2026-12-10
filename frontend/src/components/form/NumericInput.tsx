import { useEffect, useRef, useState } from "react";

/**
 * A number box that lets you finish typing.
 *
 * The old depth boxes round-tripped every keystroke through
 * `Number(text)` and back through `String(number)`. Typing "12." became
 * Number("12.") = 12 became "12", so the decimal point vanished the
 * instant it was pressed and 1-2-.-5 came out as 125. Decimals only
 * worked when pasted (TC-DRIL-306, TC-REAM-306, TC-COM-306).
 *
 * The fix is to keep what the user typed in local state and only report
 * the parsed number upward. The text is re-synced from the prop when
 * the value changes from elsewhere (a Cancel, a reload) but not while
 * the box has focus, so an in-progress entry is never rewritten under
 * the cursor.
 *
 * It also enforces the bounds the database enforces, so a negative
 * depth is stopped on screen rather than coming back as a CHECK
 * constraint error from SQL Server (TC-DRIL-309, TC-LOG-305,
 * TC-LOG-508, TC-AIR-409, TC-INP-204).
 */

type NumericInputProps = {
  value: number | null;
  onChange: (value: number | null) => void;

  /** Rejects anything below this. Pass 0 for depths, counts and lengths. */
  min?: number;
  max?: number;

  /** Rejects a fractional entry, for counts such as centralisers. */
  integerOnly?: boolean;

  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** Text that is on the way to a number: "", "-", "12.", "." */
function isPartialEntry(text: string): boolean {
  return /^-?\d*\.?\d*$/.test(text);
}

function clampToBounds(
  parsed: number,
  min: number | undefined,
  max: number | undefined,
): number | null {
  if (min !== undefined && parsed < min) return null;
  if (max !== undefined && parsed > max) return null;
  return parsed;
}

export function NumericInput({
  value,
  onChange,
  min,
  max,
  integerOnly = false,
  placeholder,
  disabled = false,
  readOnly = false,
  className = "",
  id,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: NumericInputProps) {
  const [text, setText] = useState(() => (value === null ? "" : String(value)));
  const isFocused = useRef(false);

  // Follow the prop when the change came from outside this box. Skipped
  // while focused so Cancel-on-another-field cannot eat a half-typed
  // number.
  useEffect(() => {
    if (isFocused.current) return;

    setText(value === null ? "" : String(value));
  }, [value]);

  function handleChange(nextText: string) {
    // A stray letter or symbol is simply not accepted, which leaves the
    // previous text in place rather than blanking the box.
    if (nextText !== "" && !isPartialEntry(nextText)) return;

    // A leading minus can never become a valid value when min is 0, so
    // refuse it at the keystroke instead of letting it sit there and
    // fail on Save.
    if (nextText.startsWith("-") && min !== undefined && min >= 0) return;

    if (integerOnly && nextText.includes(".")) return;

    setText(nextText);

    if (nextText === "" || nextText === "-" || nextText === ".") {
      onChange(null);
      return;
    }

    const parsed = Number(nextText);

    if (!Number.isFinite(parsed)) {
      onChange(null);
      return;
    }

    onChange(clampToBounds(parsed, min, max));
  }

  /**
   * On blur the text is normalised to the stored number, so "12." tidies
   * to "12" and a value that fell outside the bounds is rolled back to
   * what is actually held rather than left looking accepted.
   */
  function handleBlur() {
    isFocused.current = false;
    setText(value === null ? "" : String(value));
  }

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      value={text}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      aria-label={ariaLabel}
      aria-invalid={ariaInvalid}
      aria-describedby={ariaDescribedBy}
      onFocus={() => {
        isFocused.current = true;
      }}
      onBlur={handleBlur}
      onChange={(event) => handleChange(event.target.value)}
      className={className}
    />
  );
}
