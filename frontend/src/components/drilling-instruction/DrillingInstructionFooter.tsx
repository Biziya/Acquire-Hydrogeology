import { useTranslation } from "#shared/i18n/useTranslation.ts";
// src/components/drilling-instruction/DrillingInstructionFooter.tsx

import type { DrillingInstructionModel } from "../../types/drillingInstruction.types";

interface Props {
  data: DrillingInstructionModel;
}

export function DrillingInstructionFooter({ data }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <div className="absolute bottom-[12px] right-[11px] grid h-[94px] w-[340px] grid-cols-[105px_1fr] border-2 border-black bg-white text-[11px] font-bold">
        <div className="grid grid-rows-2 border-r border-black">
          <div className="flex items-center justify-center border-b border-black text-center">
            {t("sheet.date")}
          </div>
          <div className="flex items-center justify-center border-b border-black text-center">
            {data.date}
          </div>
        </div>

        <div className="grid grid-rows-2">
          <div className="flex items-center justify-center border-b border-black text-center">
            {t("sheet.hydrogeologist")}
          </div>
          <div className="flex items-center justify-center border-b border-black text-center">
            {data.hydrogeologist}
          </div>
        </div>
      </div>
    </>
  );
}
