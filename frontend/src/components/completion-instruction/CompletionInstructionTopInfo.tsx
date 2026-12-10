import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { concreteApronInstruction } from "#shared/utils/concreteApron.ts";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { CompletionInstructionTopInfo as TopInfo } from "../../types/completionInstruction.types";

interface Props {
  topInfo: TopInfo;
  hasConcreteApron?: boolean;
}

export function CompletionInstructionTopInfo({ topInfo, hasConcreteApron = false }: Props) {
  const { t, locale } = useTranslation();
  return (
    <div className="absolute left-[8px] right-[8px] top-[112px] grid h-[82px] grid-cols-[120px_1fr_170px] gap-[4px] text-black">
      {/* Rig box */}
      <div className="h-full border-2 border-black bg-white text-[13px] font-bold">
        <div className="grid h-full grid-rows-[28px_1fr]">
          <div className="flex items-center justify-center border-b border-black">
            <LocalizedText messageKey="sheet.rig" /></div>

          <div className="flex items-center justify-center text-[16px]">
            {topInfo.rig}
          </div>
        </div>
      </div>

      {/* Diameter box */}
      <div className="h-full border-2 border-black bg-white text-[12px] font-bold">
        <div className="grid h-1/2 grid-cols-[150px_1fr_1fr] border-b border-black">
          <div className="flex items-center justify-center border-r border-black px-1 text-center leading-tight">
            {t("sheet.drilled")}
          </div>

          <div className="flex items-center justify-center border-r border-black text-[12px]">
            {topInfo.drilledMm} mm
          </div>

          <div className="flex items-center justify-center text-[12px]">
            {topInfo.drilledLm} L/m
          </div>
        </div>

        <div className="grid h-1/2 grid-cols-[150px_1fr_1fr]">
          <div className="flex items-center justify-center border-r border-black px-1 text-center leading-tight">
            {t("sheet.casing")}
          </div>

          {/*
            "DN 100 (113 mm)". The nominal size is what gets ordered
            and what the driller works from; the OD beside it is what
            the annulus is worked out from. Printing the OD alone meant
            knowing the conversion table by heart.

            No " mm" appended here - the units belong inside the label,
            which has to cope with an off-table DN that has no
            millimetres to show and with nothing recorded at all.
          */}
          <div className="flex items-center justify-center border-r border-black px-1 text-center text-[12px] leading-tight">
            {topInfo.casingLabel}
          </div>

          <div className="flex items-center justify-center text-[12px]">
            {topInfo.casingLm === null ? "—" : `${topInfo.casingLm} L/m`}
          </div>
        </div>
      </div>
      {/* Work description + title box */}
      <div className="h-full border-2 border-black bg-white">
        <div className="flex h-[34px] items-center justify-center border-b border-black px-2 text-center text-[10px] font-bold">
          {topInfo.workDescription}
        </div>

        <div className="flex h-[44px] flex-col items-center justify-center px-1 text-center font-bold leading-tight">
          <span className="text-[11px]"><LocalizedText messageKey="ui.fillingInstruction" /></span>
          {hasConcreteApron && (
            <span className="mt-1 text-[9px]">{concreteApronInstruction(locale)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
