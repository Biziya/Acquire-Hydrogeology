import type { FillingMaterialSpecMap } from "../../utils/fillingMaterialSpecs";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import type { RefObject } from "react";

import type { CasingEquipment } from "#shared/types/common.types.ts";

import type { CompletionInstructionReportModel } from "../../types/completionInstruction.types";

import type { InstructionHeaderModel } from "#shared/types/common.types.ts";

import { InstructionHeader } from "#shared/ui/InstructionHeader.tsx";
import { CompletionInstructionTopInfo } from "./CompletionInstructionTopInfo";
import { CompletionInstructionDiagram } from "./CompletionInstructionDiagram";
import { CompletionMaterial } from "./CompletionMaterial";
import { CompletionInstructionFooter } from "./CompletionInstructionFooter";
import { createDepthScale } from "./completionMaterial.utils";
import {
  diagramMaxDepth,
  zonesForDrawing,
} from "../../utils/completionFillExtent.ts";

type CompletionInstructionReportViewProps = {
  data: CompletionInstructionReportModel | null;
  hasConcreteApron?: boolean;
  casingEquipments: CasingEquipment[];
  materialSpecs: FillingMaterialSpecMap;
  /** The hole's caliper log, for the Caliper column of the material tables. */
  caliperReadings?: readonly {
    depth: number;
    cumulativeVolume: number | null;
  }[];

  printRef?: RefObject<HTMLDivElement | null>;

  /**
   * Where the hole ends: the reaming depth, or the view's own depth
   * behind it. Without it the diagram's scale stopped at whichever
   * was deeper of the tubing shoe and the lowest filling zone, so the
   * sump below the shoe was neither drawn nor filled.
   */
  holeBottomDepthM?: number | null;
};

export function CompletionInstructionReportView({
  data,
  hasConcreteApron = false,
  casingEquipments,
  materialSpecs,
  printRef,
  holeBottomDepthM = null,
  caliperReadings = [],
}: CompletionInstructionReportViewProps) {
  if (!data) {
    return (
      <div className="overflow-auto rounded-xl bg-slate-200 p-4 print:overflow-visible print:rounded-none print:bg-white print:p-0">
        <div
          ref={printRef}
          className="
            relative mx-auto flex h-[1123px] w-[794px]
            items-center justify-center overflow-hidden
            bg-white text-sm text-slate-500 shadow-xl
            print:shadow-none
          "
        >
          <LocalizedText messageKey="ui.completionInstructionDataIsLoading" /></div>
      </div>
    );
  }

  const headerData: InstructionHeaderModel = {
    projectNo: data.projectNo,
    wellNo: data.wellNo,
    x: data.coordX,
    y: data.coordY,
    z: data.coordZ,
    contractor: data.contractor,
  };

  // One scale for the diagram and the tables beside it.
  const fillingMaterials = data.diagramState.fillingMaterials ?? [];

  /*
   * The zones as DRAWN: the deepest one is stretched to the hole
   * bottom so the gravel pack reaches the end of the hole, which is
   * how the Summary has always computed it. The stored depths are
   * untouched - see completionFillExtent.ts.
   */
  const drawnMaterials = zonesForDrawing(
    fillingMaterials.filter(
      (
        material,
      ): material is typeof material & {
        fromDepth: number;
        toDepth: number;
      } => material.fromDepth !== null && material.toDepth !== null,
    ),
    holeBottomDepthM,
  );

  const maxDepth = diagramMaxDepth(
    data.diagramState.tubingBottomDepth,
    drawnMaterials,
    holeBottomDepthM,
  );

  const depthToY = createDepthScale(maxDepth);

  return (
    <div className="overflow-auto rounded-xl bg-slate-200 p-4 print:overflow-visible print:rounded-none print:bg-white print:p-0">
      <div
        ref={printRef}
        className="
          relative mx-auto h-[1123px] w-[794px]
          overflow-hidden bg-white text-black shadow-xl
          bg-[linear-gradient(to_right,rgba(0,0,0,0.10)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.10)_1px,transparent_1px)]
          bg-[size:28px_28px]
          print:mx-0 print:shadow-none
        "
      >
        <InstructionHeader data={headerData} />

        <CompletionInstructionTopInfo topInfo={data.topInfo} hasConcreteApron={hasConcreteApron} />

        <div className="absolute bottom-[114px] left-[8px] right-[8px] top-[196px]">
          <div className="relative h-full w-full">
            <div className="absolute left-0 top-0 w-[370px]">
              <CompletionInstructionDiagram
                hasConcreteApron={hasConcreteApron}
                diagram={{
                  ...data.diagramState,
                  fillingMaterials: drawnMaterials,
                }}
                tubingIntervals={data.tubingIntervals ?? []}
                casingEquipments={casingEquipments}
                depthToY={depthToY}
              />
            </div>

            <div className="absolute left-[390px] right-0 top-0">
              <CompletionMaterial
                materialSpecs={materialSpecs}
                materials={fillingMaterials}
                supplierNames={data.materialSuppliers}
                holeDiameterMm={data.topInfo.drilledMm}
                casingDiameterMm={data.topInfo.casingMm}
                casingBottomDepthM={data.diagramState.tubingBottomDepth ?? null}
                boreholeBottomY={depthToY(maxDepth)}
                caliperReadings={caliperReadings}
              />
            </div>
          </div>
        </div>

        <CompletionInstructionFooter data={data} />
      </div>
    </div>
  );
}
