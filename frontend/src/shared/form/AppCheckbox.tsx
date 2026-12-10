import { useTranslation } from "#shared/i18n/useTranslation.ts";
/**
 * A yes/no field on the General Info sheet.
 *
 * These were Yes/No dropdowns, which take three interactions to answer
 * a two-state question - open, read two options, pick one - and look
 * like the reference-table selects beside them even though they carry
 * nothing from a reference table.
 *
 * Read mode is unchanged: still the words "Yes" and "No", because a
 * printed or on-screen record reads better as a word than as a tick a
 * reader has to interpret. Only the editing control changes.
 */

type AppCheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /**
   * Text beside the box, for a question the row label does not answer
   * on its own. Omit where the label already says it ("Coring").
   */
  caption?: string;
};

export function AppCheckbox({
  checked,
  onChange,
  disabled = false,
  caption,
}: AppCheckboxProps) {
  const { t } = useTranslation();
  return (
    <label
      className={`
        flex h-9 items-center gap-2 text-[13px] leading-snug
        ${
          disabled
            ? "cursor-not-allowed text-[var(--color-ink-faint)]"
            : "cursor-pointer text-[var(--color-ink)]"
        }
      `}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="
          h-4 w-4 shrink-0 rounded border-[var(--color-rule)]
          accent-[var(--color-accent)]
          disabled:cursor-not-allowed
        "
      />

      {/*
        The state is said in words next to the box as well as shown by
        it. A bare tick in a column of numbers is easy to misread at a
        glance, and this keeps edit mode and read mode saying the same
        thing.
      */}
      <span>{caption ?? (checked ? t("dynamic.yes") : t("dynamic.no"))}</span>
    </label>
  );
}
