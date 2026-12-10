import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { resolveInitialLocale, type Locale } from "./locales.ts";
import { translate } from "./translate.ts";
import { I18nContext, type I18nContextValue } from "./context.ts";

/*
 * The React half of i18n: carries the chosen language down the tree
 * and remembers it between sessions. Every decision about what a
 * given key resolves to lives in translate.ts instead, which is pure
 * and unit tested - this file only supplies the locale.
 */

/** Where the chosen language is remembered. */
const STORAGE_KEY = "hg.locale";

/**
 * Reads the remembered language.
 *
 * Wrapped because storage is not always there to be read: Safari in
 * private browsing throws on access rather than returning null, and
 * the app is also rendered on machines with site data disabled. A
 * language selector is not worth a white screen, so a failure here
 * means "no preference saved" and nothing more.
 */
function readStoredLocale(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredLocale(locale: Locale): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* Preference is not persisted; the session still works. */
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  /*
   * Resolved once, lazily, rather than on every render: reading
   * storage and the browser's language list is work that only the
   * first render needs, and re-resolving later would fight the user's
   * own choice.
   */
  const [locale, setLocaleState] = useState<Locale>(() =>
    resolveInitialLocale(readStoredLocale(), navigator.languages ?? []),
  );

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    writeStoredLocale(next);
  }, []);

  /*
   * Keep the document in step. `lang` is what a screen reader uses to
   * pick a voice and what the browser uses to hyphenate, and it is
   * read off the page by the print stylesheet too - so a sheet
   * printed in French is announced and broken as French.
   */
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key, params) => translate(locale, key, params),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
