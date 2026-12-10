import { type RefObject } from "react";
import type { TubingInstructionReportModel } from "../../types/tubingInstruction.types";
import { TubingInstructionReportView } from "./TubingInstructionReportView";
import type { CasingEquipment } from "../../types/common.types";

type Props = {
  printRef: RefObject<HTMLDivElement | null>;
  report: TubingInstructionReportModel;
  casingEquipments: CasingEquipment[];
};

export function TubingInstructionPrintView({
  printRef,
  report,
  casingEquipments,
}: Props) {
  return (
    <div ref={printRef}>
      <TubingInstructionReportView
        data={report}
        casingEquipments={casingEquipments}
      />
    </div>
  );
}

TubingInstructionPrintView.displayName = "TubingInstructionPrintView";
