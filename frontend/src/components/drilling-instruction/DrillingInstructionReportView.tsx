import type { RefObject } from "react";
import type { DrillingInstructionModel } from "../../types/drillingInstruction.types";
import type { InstructionHeaderModel } from "#shared/types/common.types.ts";
import type { LithologyLayer } from "#features/lithology/types.ts";

import { InstructionHeader } from "#shared/ui/InstructionHeader.tsx";
import { DrillingInstructionTopInfo } from "./DrillingInstructionTopInfo";
import { BoreholeInstructionDiagram } from "./BoreholeInstructionDiagram";
import { LithologicalLogDiagram } from "#features/lithology/LithologicalLogDiagram.tsx";
import { DrillingInstructionFooter } from "./DrillingInstructionFooter";

interface Props {
  data: DrillingInstructionModel;
  lithologyLayers: LithologyLayer[];
  printRef?: RefObject<HTMLDivElement | null>;
}

export function DrillingInstructionReportView({
  data,
  lithologyLayers,
  printRef,
}: Props) {
  const maxDepth = Number(data.finalDepth) || 0;
  const headerData: InstructionHeaderModel = {
    projectNo: data.projectNo,
    wellNo: data.wellNo,
    x: data.x,
    y: data.y,
    z: data.z,
    contractor: data.contractor,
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
          instructionTitle="Drilling Instruction"
        />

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

        <DrillingInstructionFooter data={data} />
      </div>
    </div>
  );
}
