import type { RefObject } from "react";
import { ReamingInstructionReportView } from "./ReamingInstructionReportView";
import type { LithologyLayer } from "../../types/lithology.types";
import type { ReamingInstructionModel } from "../../types/reamingInstruction.types";

interface Props {
  printRef: RefObject<HTMLDivElement | null>;
  data: ReamingInstructionModel;
  lithologyLayers: LithologyLayer[];
  isReaming: boolean;
}

export function ReamingInstructionPrintView({
  printRef,
  data,
  lithologyLayers,
  isReaming,
}: Props) {
  return (
    <ReamingInstructionReportView
      printRef={printRef}
      data={data}
      lithologyLayers={lithologyLayers}
      isReaming={isReaming}
    />
  );
}
