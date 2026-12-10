// src/i18n/useTranslation.ts
//
// The translator for the current language. Separate from the provider
// so that file exports only a component; see context.ts.

import { useContext } from "react";

import { I18nContext, type I18nContextValue } from "./context.ts";

/**
 * Throws when used outside the provider rather than quietly falling
 * back to English. A component rendered outside the tree would
 * otherwise look correct to an English-speaking developer and be
 * stuck in English for everybody else - the hardest kind of i18n bug
 * to notice.
 */
export function useTranslation(): I18nContextValue {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error("useTranslation must be used inside <I18nProvider>");
  }

  return context;
}
