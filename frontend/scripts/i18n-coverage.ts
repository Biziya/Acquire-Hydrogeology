// src/i18n/coverage.ts
//
// "What is left to translate?" - a question somebody will ask every
// week while the catalogues are being filled in.
//
// Run it with:
//
//   node --experimental-strip-types src/i18n/coverage.ts
//
// It is a report, not a gate. It always exits 0: a half-translated
// language is the expected state for months, and failing a build over
// it would only teach everyone to ignore the output.

import { en, type MessageKey } from "../src/shared/i18n/messages/en.ts";
import { LOCALES, FALLBACK_LOCALE } from "../src/shared/i18n/locales.ts";
import { CATALOGUES, missingKeys, placeholdersIn } from "../src/shared/i18n/translate.ts";

const total = Object.keys(en).length;

console.log(`${total} keys defined in en.ts\n`);

for (const locale of LOCALES) {
  const missing = missingKeys(locale);
  const done = total - missing.length;
  const percent = total === 0 ? 100 : Math.round((done / total) * 100);

  console.log(`${locale}: ${done}/${total} (${percent}%)`);

  if (locale === FALLBACK_LOCALE) continue;

  for (const key of missing) {
    console.log(`    missing  ${key}`);
  }

  /*
   * Placeholder drift is worth reporting beside the count: a string
   * that is "translated" but has lost its {depth} is worse than one
   * that was never translated, because it silently prints a sentence
   * with a hole in it.
   */
  for (const [key, value] of Object.entries(CATALOGUES[locale])) {
    const expected = placeholdersIn(en[key as MessageKey]).sort();
    const actual = placeholdersIn(value).sort();

    if (JSON.stringify(expected) !== JSON.stringify(actual)) {
      console.log(
        `    PLACEHOLDER  ${key}: expected ${JSON.stringify(expected)}, has ${JSON.stringify(actual)}`,
      );
    }
  }
}
