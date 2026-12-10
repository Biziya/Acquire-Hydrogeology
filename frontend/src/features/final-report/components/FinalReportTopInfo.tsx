import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { finalReportText } from "./finalReportText.ts";
import { formatNumber } from "#shared/utils/format.ts";

/**
 * The second header band of the Final Report sheet.
 *
 * Same geometry as the instruction sheets and the Completion Report —
 * 120px / 1fr / 170px, 82px tall, at top-[112px] — so all four line up
 * when they are printed together.
 *
 * The middle box maps almost directly onto the instruction sheet's:
 * the workbook's Final_Report carries a diameter table at R7:T9 with
 * the same mm and L/m columns, so Drilled stays Drilled and the casing
 * rows below it name the string rather than a single size.
 */

type Props = {
  finalDepthM: number | null;

  drilledMm: number | null;
  drilledLitresPerMetre: number | null;

  upperCasingOdMm: number | null;
  upperCasingLitresPerMetre: number | null;

  lowerCasingOdMm: number | null;
  lowerCasingLitresPerMetre: number | null;

  /** Without one, the string is a single diameter and says so. */
  hasCrossover: boolean;
};

function DiameterRow({
  label,
  mm,
  litresPerMetre,
  last = false,
}: {
  label: string;
  mm: number | null;
  litresPerMetre: number | null;
  last?: boolean;
}) {
  return (
    <div
      className={`grid grid-cols-[150px_1fr_1fr] ${
        last ? "" : "border-b border-black"
      }`}
    >
      <div className="flex items-center justify-center border-r border-black px-1 text-center leading-none">
        {label}
      </div>

      <div className="flex items-center justify-center border-r border-black tabular">
        {mm === null ? "-" : `${formatNumber(mm, { decimals: 1 })} mm`}
      </div>

      <div className="flex items-center justify-center tabular">
        {litresPerMetre === null
          ? "-"
          : `${formatNumber(litresPerMetre, { decimals: 0 })} L/m`}
      </div>
    </div>
  );
}

export function FinalReportTopInfo({
  finalDepthM,
  drilledMm,
  drilledLitresPerMetre,
  upperCasingOdMm,
  upperCasingLitresPerMetre,
  lowerCasingOdMm,
  lowerCasingLitresPerMetre,
  hasCrossover,
}: Props) {
  const { locale } = useTranslation();
  const words = finalReportText(locale);
  return (
    <div className="absolute left-[8px] right-[8px] top-[112px] grid h-[82px] grid-cols-[120px_1fr_170px] gap-[4px] text-black">
      {/* The single standalone figure, where the rig sits on an instruction */}
      <div className="h-full border-2 border-black bg-white font-bold">
        <div className="grid h-full grid-rows-[34px_1fr]">
          <div className="flex items-center justify-center border-b border-black px-1 text-center text-[11px] leading-tight">
            {words.finalDepth}
          </div>

          <div className="flex items-center justify-center text-[16px] tabular">
            {formatNumber(finalDepthM, { decimals: 2 })}
          </div>
        </div>
      </div>

      {/* The diameter table, as Final_Report!R7:T9 has it */}
      <div className="h-full border-2 border-black bg-white text-[11px] font-bold">
        <div
          className={`grid h-full ${hasCrossover ? "grid-rows-3" : "grid-rows-2"}`}
        >
          <DiameterRow
            label={words.drilled}
            mm={drilledMm}
            litresPerMetre={drilledLitresPerMetre}
          />

          {/*
            With no crossover the string is one diameter the whole way,
            and the sheet labels it "Tubing & Screen" rather than
            splitting it into an upper and a lower that are the same.
          */}
          <DiameterRow
            label={hasCrossover ? words.upper : words.tubingScreen}
            mm={upperCasingOdMm}
            litresPerMetre={upperCasingLitresPerMetre}
            last={!hasCrossover}
          />

          {hasCrossover && (
            <DiameterRow
              label={words.lower}
              mm={lowerCasingOdMm}
              litresPerMetre={lowerCasingLitresPerMetre}
              last
            />
          )}
        </div>
      </div>

      {/* Sheet title */}
      <div className="h-full border-2 border-black bg-white">
        <div className="flex h-[34px] items-center justify-center border-b border-black px-2 text-center text-[11px] font-bold leading-tight">
          {words.finalFilling}
        </div>

        <div className="flex h-[44px] items-center justify-center text-center text-[12px] font-bold leading-tight">
          {locale === "fr" ? "État de remplissage" : locale === "mn" ? "Дүүргэлтийн тайлан" : "Filling record"}
        </div>
      </div>
    </div>
  );
}
