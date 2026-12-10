// src/i18n/locales.ts
//
// Which languages the app speaks, and how to decide which one to open
// in. Kept free of imports so it can be unit tested directly.

/** Every language the app offers. */
export const LOCALES = ["en", "mn", "fr"] as const;

export type Locale = (typeof LOCALES)[number];

/**
 * The language a message falls back to when it has not been
 * translated yet, and the language the key list is defined in.
 *
 * English rather than Mongolian because the catalogue's keys and the
 * database's own values are English; a missing French string showing
 * English is a smaller surprise than one showing Cyrillic.
 */
export const FALLBACK_LOCALE: Locale = "en";

/**
 * How each language names itself, for the selector.
 *
 * In its own language, never translated. A French speaker looking for
 * their language scans for "Français", not for "French" rendered in
 * Mongolian - which is what a translated list would show them.
 */
export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  mn: "Монгол",
  fr: "Français",
};

/** Whether an arbitrary value is one of the languages we support. */
export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === "string" && (LOCALES as readonly string[]).includes(value)
  );
}

/**
 * The language to start in.
 *
 * A previously saved choice wins outright - it is the only one the
 * user made deliberately. Failing that the browser's preferences are
 * read in order, matching on the primary subtag so that "fr-CA" and
 * "mn-Cyrl-MN" both land somewhere sensible. Failing that, English.
 *
 * Both inputs are whatever the platform handed over, so neither is
 * trusted: a stored value from an older build naming a language that
 * no longer exists is ignored rather than propagated.
 */
export function resolveInitialLocale(
  storedChoice: string | null | undefined,
  browserPreferences: readonly string[] = [],
): Locale {
  if (isLocale(storedChoice)) return storedChoice;

  for (const preference of browserPreferences) {
    const primarySubtag = preference.split("-")[0]?.toLowerCase();

    if (isLocale(primarySubtag)) return primarySubtag;
  }

  return FALLBACK_LOCALE;
}
