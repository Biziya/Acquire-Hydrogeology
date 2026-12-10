import { LOCALES, LOCALE_LABELS, type Locale } from "../../i18n/locales.ts";
import { useTranslation } from "../../i18n/useTranslation.ts";

/*
 * The language selector.
 *
 * A plain <select> rather than a custom dropdown: it is three options
 * that change rarely, it is reachable by keyboard and by screen
 * reader without any work, and on a phone it opens the native picker.
 *
 * `print:hidden` because this is a control, not part of the record -
 * the sheets print in whichever language is chosen, but the thing
 * that chose it does not belong on the paper.
 */
export function LanguageSelector({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useTranslation();

  return (
    <label className={`flex items-center gap-2 print:hidden ${className}`}>
      {/*
        The label is an icon rather than the word "Language", which
        would itself need translating and would be the one string a
        user cannot read when they are lost in the wrong language.
      */}
      <span aria-hidden="true" className="text-[var(--color-ink-muted)]">
        🌐
      </span>

      <span className="sr-only">{t("generalInfo.language")}</span>

      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as Locale)}
        className="rounded border border-[var(--color-rule)] bg-[var(--color-sheet)] px-2 py-1 text-[12px] text-[var(--color-ink)]"
      >
        {LOCALES.map((option) => (
          <option key={option} value={option}>
            {/* Each language names itself, never translated. */}
            {LOCALE_LABELS[option]}
          </option>
        ))}
      </select>
    </label>
  );
}
