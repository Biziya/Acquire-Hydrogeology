import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
// src/components/drilling-instruction/DrillingInstructionTopInfo.tsx

import type { DrillingInstructionModel } from "../../types/drillingInstruction.types";

interface Props {
  data: DrillingInstructionModel;
  instructionTitle: string;
}

export function DrillingInstructionTopInfo({ data, instructionTitle }: Props) {
  return (
    <div className="absolute left-[8px] right-[8px] top-[112px] grid h-[82px] grid-cols-[150px_150px_1fr] gap-[4px] text-black">
      {/* Rig box */}
      <div className="h-full border-2 border-black bg-white text-[13px] font-bold">
        <div className="grid h-full grid-rows-[28px_1fr]">
          <div className="flex items-center justify-center border-b border-black">
            <LocalizedText messageKey="sheet.rig" /></div>

          <div className="flex items-center justify-center text-[16px]">
            {data.rig}
          </div>
        </div>
      </div>

      {/* Diameter box */}
      <div className="h-full border-2 border-black bg-white text-[12px] font-bold">
        <div className="grid h-1/2 grid-cols-[100px_1fr] border-b border-black">
          <div className="flex items-center justify-center border-r border-black">
            {data.diameterInch}
          </div>

          <div className="flex items-center justify-center text-[9px] uppercase">
            <LocalizedText messageKey="ui.inch" /></div>
        </div>

        <div className="grid h-1/2 grid-cols-[100px_1fr]">
          <div className="flex items-center justify-center border-r border-black">
            {data.diameterMm}
          </div>

          <div className="flex items-center justify-center text-[9px] uppercase">
            <LocalizedText messageKey="ui.mm2" /></div>
        </div>
      </div>

      {/* Work description + title box */}
      <div className="h-full border-2 border-black bg-white">
        <div className="flex h-[34px] items-center justify-center border-b border-black px-2 text-center text-[12px] font-bold">
          {data.workDescription}
        </div>

        <div className="flex h-[44px] items-center justify-center text-[18px] font-bold">
          {instructionTitle}
        </div>
      </div>
    </div>
  );
}
