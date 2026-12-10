import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useContext, type ReactNode } from "react";

import { isRequiredLabel } from "../../utils/generalInfoValidation";
import { GeneralInfoEditingContext } from "./GeneralInfoEditingContext";

/**
 * One line of the record: what it is, what it reads, what unit it is in.
 *
 * The unit lives in its own fixed column so that "m", "mm" and "inch"
 * stack vertically down the sheet and the values stay aligned against
 * them. With the unit inline — the previous layout — a column of depths
 * ragged out and stopped being scannable, which is the whole point of a
 * specification sheet.
 */

type GeneralInfoRowProps = {
  label: string;
  unit?: string;
  children: ReactNode;
  /** Marks a field that cannot be edited in the current state. */
  muted?: boolean;
  /** A validation message shown beneath the value. */
  error?: string;
  /** Explains why the field is unavailable, e.g. "Coring is off". */
  hint?: string;
};

export function GeneralInfoRow({
  label,
  unit,
  children,
  muted = false,
  error,
  hint,
}: GeneralInfoRowProps) {
  const { t } = useTranslation();
  const isEditing = useContext(GeneralInfoEditingContext);

  return (
    <div
      className={`
        grid grid-cols-[minmax(7.5rem,1fr)_minmax(0,1.1fr)_2.75rem]
        items-center gap-x-3 border-b border-[var(--color-rule)]
        px-4 py-1.5 last:border-b-0
        ${muted ? "opacity-55" : ""}
      `}
    >
      <label className="text-[12px] font-medium leading-snug text-[var(--color-ink-muted)]">
        {label}
        {/*
          Only while editing. On a sheet that is read far more often
          than it is filled in, asterisks on a finished record are
          noise - and the save already names any mandatory field left
          empty.
        */}
        {isEditing && isRequiredLabel(label) && (
          <span
            aria-hidden="true"
            title={t("ui.required")}
            className="ml-0.5 text-[var(--color-danger)]"
          >
            *
          </span>
        )}
      </label>

      <div className="min-w-0">{children}</div>

      <div className="text-[11px] leading-none text-[var(--color-ink-faint)]">
        {unit ?? ""}
      </div>

      {(error || hint) && (
        <p
          className={`
            col-span-3 pt-1 text-[11px] leading-snug
            ${error ? "text-[var(--color-danger)]" : "text-[var(--color-ink-faint)]"}
          `}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

/**
 * A value in read mode. Plain text rather than a disabled input box:
 * the sheet is read far more often than it is edited, and a page of
 * greyed-out boxes is much harder to scan than a page of values.
 */
export function ReadValue({
  children,
  numeric = false,
}: {
  children: ReactNode;
  numeric?: boolean;
}) {
  const isEmpty =
    children === null ||
    children === undefined ||
    children === "" ||
    children === "-";

  return (
    <div
      className={`
        truncate text-right text-[13px] leading-snug
        ${numeric ? "tabular" : ""}
        ${
          isEmpty
            ? "text-[var(--color-ink-faint)]"
            : "font-medium text-[var(--color-ink)]"
        }
      `}
    >
      {isEmpty ? "—" : children}
    </div>
  );
}
