import type { Locale } from "#shared/i18n/locales.ts";

/** Self-contained text for the session picker; avoids overwriting existing i18n catalogs. */
export const AIRLIFT_SESSION_TEXT: Record<Locale, {
  heading: string; newAirlift: string; noSessions: string; unsaved: string; supervision: string; saving: string; missing: string;
  loading: string; sessionDate: string; sessionId: string;
}> = {
  en: {
    heading: "Airlift sessions", newAirlift: "New Airlift",
    unsaved: "The airlift sheet has unsaved changes. Leave and discard them?",
    supervision: "Well development supervision sheet", saving: "Saving…", missing: "No development sheet for",
    noSessions: "No saved Airlift sessions yet.", loading: "Loading sessions…",
    sessionDate: "Date", sessionId: "Session",
  },
  mn: {
    heading: "Airlift бүртгэлүүд", newAirlift: "Шинэ Airlift",
    unsaved: "Airlift-ийн хадгалаагүй өөрчлөлт байна. Гараад өөрчлөлтийг хүчингүй болгох уу?",
    supervision: "Цооногийн хөгжүүлэлтийн хяналтын хуудас", saving: "Хадгалж байна…", missing: "Airlift бүртгэлгүй цооног:",
    noSessions: "Хадгалсан Airlift бүртгэл алга.", loading: "Бүртгэлүүдийг уншиж байна…",
    sessionDate: "Огноо", sessionId: "Бүртгэл",
  },
  fr: {
    heading: "Sessions d'air lift", newAirlift: "Nouvel air lift",
    unsaved: "Les modifications de l’air lift ne sont pas enregistrées. Quitter sans enregistrer ?",
    supervision: "Feuille de suivi du développement du puits", saving: "Enregistrement…", missing: "Aucune fiche de développement pour",
    noSessions: "Aucune session d'air lift enregistrée.", loading: "Chargement des sessions…",
    sessionDate: "Date", sessionId: "Session",
  },
};
