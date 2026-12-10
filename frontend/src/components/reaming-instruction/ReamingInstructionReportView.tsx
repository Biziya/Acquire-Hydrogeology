import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import type { RefObject } from "react";
import type { InstructionHeaderModel } from "#shared/types/common.types.ts";
import type { ReamingInstructionModel } from "../../types/reamingInstruction.types";

import { InstructionHeader } from "#shared/ui/InstructionHeader.tsx";
import { DrillingInstructionTopInfo } from "#features/drilling-instruction/components/DrillingInstructionTopInfo.tsx";
import { BoreholeInstructionDiagram } from "#features/drilling-instruction/components/BoreholeInstructionDiagram.tsx";
import { DrillingInstructionFooter } from "#features/drilling-instruction/components/DrillingInstructionFooter.tsx";
import { LithologicalLogDiagram } from "#features/lithology/LithologicalLogDiagram.tsx";
import type { LithologyLayer } from "#features/lithology/types.ts";

type ReamingInstructionReportViewProps = {
  data: ReamingInstructionModel;
  printRef?: RefObject<HTMLDivElement | null>;
  lithologyLayers: LithologyLayer[];
  isReaming: boolean;
};

export function ReamingInstructionReportView({
  data,
  printRef,
  lithologyLayers,
  isReaming,
}: ReamingInstructionReportViewProps) {
  const maxDepth = Number(data.finalDepth) || 0;
  const headerData: InstructionHeaderModel = {
    projectNo: data.projectNo,
    wellNo: data.wellNo,
    contractor: data.contractor,
    x: data.x,
    y: data.y,
    z: data.z,
  };

  return (
    <div className="overflow-auto rounded-xl bg-slate-200 p-4">
      <div
        ref={printRef}
        className="
          relative mx-auto overflow-hidden bg-white text-black shadow-xl
          w-[794px] h-[1123px]
          bg-[linear-gradient(to_right,rgba(0,0,0,0.10)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.10)_1px,transparent_1px)]
          bg-[size:28px_28px]
          print:shadow-none
        "
      >
        <InstructionHeader data={headerData} />
        <DrillingInstructionTopInfo
          data={data}
          instructionTitle="Reaming Instruction"
        />

        {isReaming ? (
          <div className="absolute left-[8px] right-[8px] top-[196px] grid grid-cols-2 gap-4">
            <div className="flex justify-center">
              <BoreholeInstructionDiagram data={data} />
            </div>

            <div className="flex justify-center">
              <LithologicalLogDiagram
                layers={lithologyLayers}
                maxDepth={maxDepth}
              />
            </div>
          </div>
        ) : (
          <div className="absolute left-[8px] right-[8px] top-[196px] bottom-[80px] flex items-center justify-center">
            <p className="text-4xl font-bold text-black"><LocalizedText messageKey="ui.noReaming" /></p>
          </div>
        )}

        <DrillingInstructionFooter data={data} />
      </div>
    </div>
  );
}
