import type { RefObject } from "react";
import type { DrillingInstructionModel } from "../../types/drillingInstruction.types";
import { DrillingInstructionReportView } from "./DrillingInstructionReportView";
import type { LithologyLayer } from "../../types/lithology.types";

interface Props {
  printRef: RefObject<HTMLDivElement | null>;
  data: DrillingInstructionModel;
  lithologyLayers: LithologyLayer[];
}

export function DrillingInstructionPrintView({
  printRef,
  data,
  lithologyLayers,
}: Props) {
  return (
    <DrillingInstructionReportView
      printRef={printRef}
      data={data}
      lithologyLayers={lithologyLayers}
    />
  );
}
