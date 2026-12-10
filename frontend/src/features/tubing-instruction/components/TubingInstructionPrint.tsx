import type { RefObject } from "react";

import type { CasingEquipment, ScreenMaterial, Supplier } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";

import type { TubingInstructionReportModel } from "../types.ts";

import { TubingInstructionReportView } from "./TubingInstructionReportView";
import { TubingPrintSummaryPages } from "./TubingPrintSummaryPages.tsx";

interface Props {
  printRef: RefObject<HTMLDivElement | null>;
  reportData: TubingInstructionReportModel;
  casingEquipments: CasingEquipment[];
  generalInfo: GeneralInfo;
  suppliers: Supplier[];
  screenMaterials: ScreenMaterial[];
  subPurpose: string | null;
}

/** The sheet as shown on screen, which is also exactly what gets printed. */
export function TubingInstructionPrint({
  printRef,
  reportData,
  casingEquipments,
  generalInfo,
  suppliers,
  screenMaterials,
  subPurpose,
}: Props) {
  return (
    /*
      The printable root. This used to be a second, hidden copy of
      the sheet parked off-screen; printing the sheet that is
      actually on screen is what the Completion page does, and it
      removes a whole duplicate render that could drift out of step
      with the one the user is looking at.
    */
    <div ref={printRef}>
      <TubingInstructionReportView
        data={reportData}
        casingEquipments={casingEquipments}
      />
      <TubingPrintSummaryPages
        report={reportData}
        casingEquipments={casingEquipments}
        generalInfo={generalInfo}
        suppliers={suppliers}
        screenMaterials={screenMaterials}
        subPurpose={subPurpose}
      />
    </div>
  );
}
