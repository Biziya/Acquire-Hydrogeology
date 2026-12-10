import { topReducerIndexOf } from "../../utils/tubingDiameters.ts";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import type { RefObject } from "react";

import type {
  CasingEquipment,
  InstructionHeaderModel,
} from "#shared/types/common.types.ts";
import type { TubingInstructionReportModel } from "../../types/tubingInstruction.types";

import { InstructionHeader } from "#shared/ui/InstructionHeader.tsx";
import { TubingInstructionTopInfo } from "./TubingInstructionTopInfo";
import { TubingInstructionDiagram } from "./TubingInstructionDiagram";
import { TubingIntervalTable } from "./TubingIntervalTable";
import { TubingInstructionFooter } from "./TubingInstructionFooter";

type TubingInstructionReportViewProps = {
  data: TubingInstructionReportModel;
  printRef?: RefObject<HTMLDivElement | null>;
  casingEquipments: CasingEquipment[];
};

export function TubingInstructionReportView({
  data,
  printRef,
  casingEquipments,
}: TubingInstructionReportViewProps) {
  if (!data) {
    return (
      <div className="overflow-auto rounded-xl bg-slate-200 p-4 print:overflow-visible print:rounded-none print:bg-white print:p-0">
        <div
          ref={printRef}
          className="
            relative mx-auto flex h-[1123px] w-[794px]
            items-center justify-center overflow-hidden bg-white
            text-sm text-slate-500 shadow-xl
            print:mx-0 print:shadow-none
          "
        >
          <LocalizedText messageKey="ui.tubingInstructionDataIsLoading" /></div>
      </div>
    );
  }

  const hasReducer = topReducerIndexOf(data.intervals, casingEquipments) !== -1;

  const headerData: InstructionHeaderModel = {
    projectNo: data.projectNo,
    wellNo: data.wellNo,
    x: data.coordX,
    y: data.coordY,
    z: data.coordZ,
    contractor: data.subContractor,
  };

  return (
    /*
     * The grey mat, the rounded corner and the 16px of padding are
     * screen furniture. Printed, they made the sheet 826 x 1155 inside
     * an A4 box of 794 x 1123, which is what pushed the Tubing sheet
     * onto a second page while the Completion sheet - which already
     * carried these overrides - fitted exactly.
     */
    <div className="overflow-auto rounded-xl bg-slate-200 p-4 print:overflow-visible print:rounded-none print:bg-white print:p-0">
      <div
        ref={printRef}
        className="
          relative mx-auto h-[1123px] w-[794px] overflow-hidden
          bg-white text-black shadow-xl
          bg-[linear-gradient(to_right,rgba(0,0,0,0.10)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.10)_1px,transparent_1px)]
          bg-[size:28px_28px]
          print:mx-0 print:shadow-none
        "
      >
        <InstructionHeader data={headerData} />

        <TubingInstructionTopInfo topInfo={data.topInfo} hasReducer={hasReducer} />

        <div
          className="
            absolute bottom-[116px] left-[8px] right-[8px]
            top-[196px] grid grid-cols-[370px_1fr] gap-4
          "
        >
          <div className="flex justify-center">
            <TubingInstructionDiagram
              diagram={data.diagram}
              intervals={data.intervals}
              casingEquipments={casingEquipments}
            />
          </div>

          {/*
            The section totals deliberately do NOT live here.
            
            This sheet is a fixed A4 box - h-[1123px] with
            overflow-hidden, and the footer owns the bottom 116px - so
            anything added below the table is clipped and draws over
            the footer. The totals sit beside the sheet on the page
            instead, where they can grow.
          */}
          <div className="w-full">
            <TubingIntervalTable
              rows={data.intervals}
              casingEquipments={casingEquipments}
            />
          </div>
        </div>

        <TubingInstructionFooter data={data} />
      </div>
    </div>
  );
}
