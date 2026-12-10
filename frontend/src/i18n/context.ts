// src/i18n/context.ts
//
// The context object alone, in a file of its own.
//
// It would read more naturally beside the provider, but a module that
// exports both a component and a non-component breaks React Fast
// Refresh - editing the provider would then remount the whole tree
// and lose whatever was half-typed on a sheet. Hence three small
// files: this, I18nProvider.tsx, and useTranslation.ts.

import { createContext } from "react";

import type { Locale } from "./locales.ts";
import type { MessageParams } from "./translate.ts";
import type { MessageKey } from "./messages/en.ts";

export type I18nContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: MessageKey, params?: MessageParams) => string;
};

export const I18nContext = createContext<I18nContextValue | null>(null);
