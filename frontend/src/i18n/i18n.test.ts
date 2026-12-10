import { test } from "node:test";
import assert from "node:assert/strict";

import {
  isLocale,
  resolveInitialLocale,
  LOCALES,
  LOCALE_LABELS,
  FALLBACK_LOCALE,
} from "./locales.ts";

import {
  CATALOGUES,
  interpolate,
  missingKeys,
  placeholdersIn,
  translate,
} from "./translate.ts";

import { en, type MessageKey } from "./messages/en.ts";

/* ------------------------------------------------------------------ */
/* Which language to open in                                           */
/* ------------------------------------------------------------------ */

test("a saved choice wins over everything else", () => {
  // The only one the user made on purpose.
  assert.equal(resolveInitialLocale("fr", ["en-GB", "mn"]), "fr");
});

test("the browser's preferences are read in order when nothing is saved", () => {
  assert.equal(resolveInitialLocale(null, ["mn", "fr"]), "mn");
  assert.equal(resolveInitialLocale(null, ["de", "fr", "mn"]), "fr");
});

test("a regional tag matches on its primary subtag", () => {
  assert.equal(resolveInitialLocale(null, ["fr-CA"]), "fr");
  assert.equal(resolveInitialLocale(null, ["mn-Cyrl-MN"]), "mn");
  assert.equal(resolveInitialLocale(null, ["EN-gb"]), "en");
});

test("nothing recognisable falls back to English", () => {
  assert.equal(resolveInitialLocale(null, []), FALLBACK_LOCALE);
  assert.equal(resolveInitialLocale(null, ["de", "ja"]), "en");
  assert.equal(resolveInitialLocale(undefined, undefined), "en");
});

test("a stored language that no longer exists is ignored, not propagated", () => {
  /*
   * A value left behind by an older build, or edited by hand. It must
   * not reach the catalogue lookup as though it were a language.
   */
  assert.equal(resolveInitialLocale("kz", ["fr"]), "fr");
  assert.equal(resolveInitialLocale("", ["fr"]), "fr");
  assert.equal(resolveInitialLocale("EN", []), "en");
});

test("isLocale refuses anything that is not one of ours", () => {
  assert.equal(isLocale("en"), true);
  assert.equal(isLocale("kz"), false);
  assert.equal(isLocale(null), false);
  assert.equal(isLocale(42), false);
  assert.equal(isLocale(undefined), false);
});

/* ------------------------------------------------------------------ */
/* Filling placeholders                                                */
/* ------------------------------------------------------------------ */

test("a placeholder is replaced by its named param", () => {
  assert.equal(interpolate("{count} issues", { count: 3 }), "3 issues");
});

test("a param may appear more than once, or not at all", () => {
  assert.equal(interpolate("{a} and {a}", { a: "x" }), "x and x");
  assert.equal(interpolate("plain text", { a: "x" }), "plain text");
});

test("a missing param leaves the placeholder visible", () => {
  /*
   * "the final depth of {depth} m" is obviously broken and names what
   * is missing. "the final depth of undefined m" reads like a data
   * problem and gets chased in the wrong place.
   */
  assert.equal(interpolate("depth of {depth} m"), "depth of {depth} m");
  assert.equal(
    interpolate("depth of {depth} m", { other: 1 }),
    "depth of {depth} m",
  );
});

test("a zero param is substituted, not treated as absent", () => {
  // 0 m is a reading. `name in params`, never a truthiness check.
  assert.equal(interpolate("{depth} m", { depth: 0 }), "0 m");
  assert.equal(interpolate("{name}!", { name: "" }), "!");
});

/* ------------------------------------------------------------------ */
/* Looking a message up                                                */
/* ------------------------------------------------------------------ */

test("a translated key is returned in the requested language", () => {
  assert.equal(translate("mn", "sheet.drilled"), "Өрөмдсөн");
  assert.equal(translate("fr", "sheet.drilled"), "Foré");
  assert.equal(translate("en", "sheet.drilled"), "Drilled");
});

test("all three languages provide their own action label", () => {
  assert.equal(translate("en", "action.save"), "Save");
  assert.equal(translate("mn", "action.save"), "Хадгалах");
  assert.equal(translate("fr", "action.save"), "Enregistrer");
});

test("fallback is per key if a translation is temporarily absent", () => {
  const original = CATALOGUES.fr["action.print"];
  try {
    CATALOGUES.fr["action.print"] = undefined;
    assert.equal(translate("fr", "action.print"), en["action.print"]);
    assert.equal(translate("fr", "sheet.drilled"), "Foré");
  } finally {
    CATALOGUES.fr["action.print"] = original;
  }
});

test("an unknown key returns the key itself rather than blank", () => {
  /*
   * On a printed drilling record a blank cell is indistinguishable
   * from a field nobody filled in. "sheet.notAKey" is unmistakably a
   * bug and names what is missing.
   */
  const unknown = "sheet.notAKey" as MessageKey;

  assert.equal(translate("en", unknown), "sheet.notAKey");
  assert.equal(translate("fr", unknown), "sheet.notAKey");
});

test("an unknown locale falls back rather than throwing", () => {
  /*
   * `MessageKey` and `Locale` do not survive to runtime, so a value
   * computed at runtime can still arrive here. Translation sits on
   * every render path and must never be the thing that fails.
   */
  const bogus = "kz" as never;

  assert.equal(translate(bogus, "sheet.drilled"), "Drilled");
});

test("placeholders are filled in whichever language answers", () => {
  assert.equal(
    translate("fr", "import.issueCount", { count: 2 }),
    "2 problèmes trouvés dans ce classeur",
  );

  // The Mongolian translation also interpolates the named value.
  assert.equal(
    translate("mn", "import.issueCount", { count: 2 }),
    "Энэ ажлын дэвтэрт 2 асуудал илэрлээ",
  );
});

/* ------------------------------------------------------------------ */
/* Catalogue integrity                                                 */
/* ------------------------------------------------------------------ */

test("every catalogue only uses keys English defines", () => {
  /*
   * A key in fr.ts that English has lost is dead weight that no
   * screen will ever ask for - and usually means a rename landed in
   * one catalogue and not the others.
   */
  const known = new Set(Object.keys(en));

  for (const locale of LOCALES) {
    for (const key of Object.keys(CATALOGUES[locale])) {
      assert.ok(
        known.has(key),
        `${locale}.ts defines "${key}", which en.ts does not`,
      );
    }
  }
});

test("a translation uses exactly the placeholders English does", () => {
  /*
   * The commonest way a translated string goes wrong, and one that
   * otherwise only shows up on whichever screen happens to use it.
   * Order is not checked - French and Mongolian reorder freely, which
   * is the whole point of naming placeholders.
   */
  for (const locale of LOCALES) {
    for (const [key, value] of Object.entries(CATALOGUES[locale])) {
      const expected = placeholdersIn(en[key as MessageKey]).sort();
      const actual = placeholdersIn(value).sort();

      assert.deepEqual(
        actual,
        expected,
        `${locale}.ts "${key}" expects ${JSON.stringify(expected)} but has ${JSON.stringify(actual)}`,
      );
    }
  }
});

test("English is complete by construction", () => {
  assert.deepEqual(missingKeys("en"), []);
});

test("every language has a label, written in that language", () => {
  for (const locale of LOCALES) {
    assert.ok(LOCALE_LABELS[locale], `${locale} has no label`);
  }

  // Not translated: a French speaker scans for "Français".
  assert.equal(LOCALE_LABELS.fr, "Français");
  assert.equal(LOCALE_LABELS.mn, "Монгол");
});

test("English, Mongolian and French catalogues have no missing keys", () => {
  for (const locale of LOCALES) {
    assert.deepEqual(missingKeys(locale), []);
  }
});

test("printed headings use only the selected language", () => {
  assert.equal(translate("en", "tubing.sectionLengths"), "Section lengths");
  assert.equal(translate("mn", "tubing.sectionLengths"), "Хэсгийн урт");
  assert.equal(translate("fr", "tubing.sectionLengths"), "Longueurs des sections");
  assert.equal(translate("en", "sheet.cumulativeLength"), "Cumulative length");
  assert.equal(translate("mn", "sheet.cumulativeLength"), "Хуримтлагдсан урт");
});

test("localized tubing labels retain zero values", () => {
  assert.equal(translate("mn", "tubing.slot", { size: 0 }), "Завсар 0 мм");
  assert.equal(translate("fr", "tubing.quantity", { count: 0 }), "Quantité : 0");
  assert.equal(
    translate("en", "tubing.unknownEquipmentWithId", { id: "4" }),
    "Unknown equipment (4)",
  );
});

/* ------------------------------------------------------------------ */
/* Dynamic UI messages: no joined fragments and no lost zeros          */
/* ------------------------------------------------------------------ */

test("dynamic loading messages interpolate hole ids in every catalogue", () => {
  for (const locale of LOCALES) {
    const message = translate(locale, "dynamic.loadingTubing", {
      holeId: "IZO_450_056_39_B",
    });
    assert.ok(message.includes("IZO_450_056_39_B"));
    assert.ok(!message.includes("{holeId}"));
  }
});

test("dynamic progress counts preserve zero and the full sentence", () => {
  for (const locale of LOCALES) {
    const message = translate(locale, "dynamic.summaryReading", {
      completed: 0,
      total: 12,
    });
    assert.ok(message.includes("0"));
    assert.ok(message.includes("12"));
    assert.ok(!message.includes("{completed}"));
  }
});

test("missing dynamic values remain conspicuous instead of undefined", () => {
  assert.equal(
    translate("en", "dynamic.missingTubing"),
    "No tubing instruction for {holeId} yet",
  );
});


test("dynamic notices retain named placeholders across locales", () => {
  for (const locale of LOCALES) {
    assert.equal(translate(locale, "dynamic.searchNoMatches", { query: "PVC" }), "Nothing matches “PVC”.");
    assert.match(translate(locale, "dynamic.completionRequiresTubing", { holeId: "HOLE_1" }), /HOLE_1/);
  }
});
