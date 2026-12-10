// src/i18n/translate.ts
//
// Looking a message up, and filling its placeholders in. Pure, so the
// whole of the behaviour below is reachable from a node --test file
// without a DOM.
//
// Everything a caller cares about is decided here rather than in the
// React layer, which exists only to carry the current locale down the
// tree. That split is what makes the rules testable: fallback,
// interpolation and the never-throw guarantee are all in this file.

import { en, type Catalogue, type MessageKey } from "./messages/en.ts";
import { mn } from "./messages/mn.ts";
import { fr } from "./messages/fr.ts";

import { FALLBACK_LOCALE, type Locale } from "./locales.ts";

/** Values a placeholder may be filled with. */
export type MessageParams = Record<string, string | number>;

export const CATALOGUES: Record<Locale, Catalogue> = {
  en,
  mn,
  fr,
};

/** Matches {name} but not {{escaped}} - see interpolate below. */
const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * Fills {name} placeholders from `params`.
 *
 * A placeholder with no matching param is left standing rather than
 * replaced with "undefined": a sheet reading "{depth}" is obviously
 * broken and gets reported, whereas one reading "deeper than the
 * final depth of undefined m" looks like a data problem and gets
 * chased in the wrong place.
 */
export function interpolate(
  template: string,
  params: MessageParams = {},
): string {
  return template.replace(PLACEHOLDER, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}

/**
 * The message for `key` in `locale`, with its placeholders filled.
 *
 * Three steps, in order:
 *
 *   1. the requested language,
 *   2. English, for a key not translated yet,
 *   3. the key itself.
 *
 * Step 3 is what stops a missing string from being a blank space on a
 * printed instruction sheet. "nav.summary" in the middle of the page
 * is unmistakably a bug and names the thing that is missing; an empty
 * cell on a drilling record is indistinguishable from a field nobody
 * filled in.
 *
 * Never throws. Translation is on every render path in the app, so a
 * typo'd key must degrade rather than take the screen down with it -
 * and an untyped key can still arrive here from a value computed at
 * runtime, past the reach of `MessageKey`.
 */
export function translate(
  locale: Locale,
  key: MessageKey,
  params?: MessageParams,
): string {
  const requested = CATALOGUES[locale]?.[key];

  if (typeof requested === "string" && requested !== "") {
    return interpolate(requested, params);
  }

  const fallback = CATALOGUES[FALLBACK_LOCALE]?.[key];

  if (typeof fallback === "string" && fallback !== "") {
    return interpolate(fallback, params);
  }

  return key;
}

/**
 * Which keys a language is still missing, for a coverage report.
 *
 * Translation lands a screen at a time, so "what is left" is a
 * question somebody will ask repeatedly. Returned sorted so two runs
 * can be diffed.
 */
export function missingKeys(locale: Locale): MessageKey[] {
  const catalogue = CATALOGUES[locale] ?? {};

  return (Object.keys(en) as MessageKey[])
    .filter((key) => {
      const value = catalogue[key];

      return typeof value !== "string" || value === "";
    })
    .sort();
}

/**
 * The placeholders a template expects, in the order they appear.
 *
 * Used by the catalogue test to check that a translation has not
 * dropped or invented a placeholder - the single most common way a
 * translated string goes wrong, and one that only shows up on the
 * screen that happens to use it.
 */
export function placeholdersIn(template: string): string[] {
  return [...template.matchAll(PLACEHOLDER)].map((match) => match[1]);
}
