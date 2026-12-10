import { useId } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";

import { LOCALES, LOCALE_LABELS } from "../../../i18n/locales.ts";
import { useTranslation } from "../../../i18n/useTranslation.ts";
import { useDropdown } from "./useDropdown.ts";
import { topBarButton } from "./styles.ts";

/**
 * The top bar's language switcher: globe and current code, opening a
 * list of languages each named in itself ("Français", not "French").
 *
 * Changing language goes through the i18n provider's own setLocale,
 * which also remembers the choice.
 */
export function LanguageMenu({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useTranslation();
  const dropdown = useDropdown();
  const menuId = useId();

  return (
    <div className={`relative ${className}`}>
      <button
        ref={dropdown.triggerRef}
        type="button"
        onClick={dropdown.toggle}
        aria-haspopup="menu"
        aria-expanded={dropdown.open}
        aria-controls={dropdown.open ? menuId : undefined}
        aria-label={`${t("topbar.language")}: ${LOCALE_LABELS[locale]}`}
        className={`${topBarButton} h-9 gap-1.5 px-2.5 text-[13px] font-semibold`}
      >
        <Globe aria-hidden="true" size={18} strokeWidth={1.5} />
        <span>{locale.toUpperCase()}</span>
        <ChevronDown aria-hidden="true" size={14} strokeWidth={1.75} className="text-slate-400" />
      </button>

      {dropdown.open && (
        <div
          {...dropdown.panelProps}
          id={menuId}
          role="menu"
          aria-label={t("topbar.language")}
          className="absolute right-0 top-full z-50 mt-2 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {LOCALES.map((option) => (
            <button
              key={option}
              type="button"
              role="menuitemradio"
              aria-checked={option === locale}
              lang={option}
              onClick={() => {
                setLocale(option);
                dropdown.close();
              }}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-[14px] text-slate-700 outline-none hover:bg-slate-100 focus-visible:bg-slate-100"
            >
              {LOCALE_LABELS[option]}
              {option === locale && (
                <Check aria-hidden="true" size={16} strokeWidth={2} className="text-slate-900" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
