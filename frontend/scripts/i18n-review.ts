/**
 * Lists keys whose non-English value is identical to English. These are
 * CANDIDATES for translation review, not necessarily mistakes: an acronym,
 * unit, brand name, or technical term may legitimately be the same.
 *
 * Run: node --experimental-strip-types src/i18n/reviewTranslations.ts
 */
import { en } from "../src/shared/i18n/messages/en.ts";
import { mn } from "../src/shared/i18n/messages/mn.ts";
import { fr } from "../src/shared/i18n/messages/fr.ts";

for (const [language, messages] of [["mn", mn], ["fr", fr]] as const) {
  const candidates = Object.entries(en).filter(([key, text]) => {
    const localized = messages[key as keyof typeof en];
    return localized === text;
  });

  console.log(`\n${language}: ${candidates.length} keys to review (same as English)`);
  for (const [key, source] of candidates) {
    console.log(`  ${key}\t${source}`);
  }
}
