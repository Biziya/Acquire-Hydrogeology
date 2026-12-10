import type { Locale } from "./locales.ts";

/** Additional feedback labels kept in one locale-aware module so copying this
 * feature never overwrites the user's newer main translation catalogues. */
export const tubingFeedbackLabels: Record<Locale, {
  startDate: string;
  centralizerPosition: string;
  centralizerLower: string;
  centralizerMiddle: string;
  centralizerUpper: string;
  positionNotChosen: string;
  aboveGroundOutside: string;
  printSupplier: string;
  printQuantity: string;
  bottomClearanceWarning: (clearance: string) => string;
}> = {
  en: {
    startDate: "Start Date",
    centralizerPosition: "Centralizer position",
    centralizerLower: "Lower",
    centralizerMiddle: "Middle",
    centralizerUpper: "Upper",
    positionNotChosen: "Choose the centralizer position for this tube.",
    aboveGroundOutside: "Out of range",
    printSupplier: "Supplier", printQuantity: "Qty",
    bottomClearanceWarning: (c) =>
      `Minimum 3 m gap to the requested borehole bottom (current: ${c} m). Save remains available.`,
  },
  mn: {
    startDate: "Эхэлсэн огноо",
    centralizerPosition: "Төвлөрүүлэгчийн байрлал",
    centralizerLower: "Доод", centralizerMiddle: "Дунд", centralizerUpper: "Дээд",
    positionNotChosen: "Төвлөрүүлэгчийн байрлалыг сонгоно уу.",
    aboveGroundOutside: "Хүрээ зөрчсөн",
    printSupplier: "Нийлүүлэгч", printQuantity: "Тоо",
    bottomClearanceWarning: (c) =>
      `Төлөвлөсөн ёроол ба Tubing-ийн төгсгөлийн зай хамгийн багадаа 3 м байх ёстой (одоо: ${c} м). Хадгалах боломжтой.`,
  },
  fr: {
    startDate: "Date de début",
    centralizerPosition: "Position du centreur",
    centralizerLower: "Bas", centralizerMiddle: "Milieu", centralizerUpper: "Haut",
    positionNotChosen: "Choisissez la position du centreur pour ce tube.",
    aboveGroundOutside: "Hors plage",
    printSupplier: "Fournisseur", printQuantity: "Qté",
    bottomClearanceWarning: (c) =>
      `Écart minimal de 3 m jusqu'au fond prévu (actuel : ${c} m). L'enregistrement reste possible.`,
  },
};
