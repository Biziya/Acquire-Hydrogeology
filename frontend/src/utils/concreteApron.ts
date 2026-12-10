/** UI labels for the existing app locales, without replacing the i18n catalogues. */
export type ApronLocale = "mn" | "fr" | "en" | string;
export function concreteApronLabel(locale: ApronLocale): string {
  return locale === "mn" ? "Бетон тавцан" : locale === "fr" ? "Dalle en béton" : "Concrete Apron";
}
export function concreteApronInstruction(locale: ApronLocale): string {
  return locale === "mn" ? "Бетон тавцан барих." : locale === "fr" ? "Construire une dalle en béton." : "Build a Concrete Apron.";
}
