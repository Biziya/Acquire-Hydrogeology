// src/mappers/mapTubingInstructionToReport.ts

import type {
  Drillhole,
  Employee,
  GravelSize,
  KeyValuePair,
  Project,
  Rig,
  SubContractor,
  ThreadType,
} from "#shared/types/common.types.ts";

import type { GeneralInfo } from "../types/generalInfo.types";

import type {
  TubingInstructionModel,
  TubingInstructionReportModel,
} from "../types/tubingInstruction.types";
import { formatCoordinate } from "#shared/utils/format.ts";
import { outsideDiameterForDn } from "#features/well-diagram/utils/casingVolume.ts";
import type { TubingSize } from "#shared/types/common.types.ts";
import { employeeName } from "#shared/utils/employeeName.ts";
import { requestedDrillingDepth } from "#shared/utils/instructionDepth.ts";

type MapTubingInstructionToReportParams = {
  tubingInstruction: TubingInstructionModel;

  project: Project;
  drillHole: Drillhole;
  generalInfo: GeneralInfo;

  subContractor: SubContractor | null;
  hydrogeologist: Employee | null;
  supervisor: Employee | null;

  rig: Rig | null;
  threadType: ThreadType | null;
  gravelSize: GravelSize | null;

  screenMaterials: KeyValuePair[];
  tubingSizes: TubingSize[];
};

import { formatInstructionFooterDate } from "#shared/utils/instructionFooterDate.ts";

export function mapTubingInstructionToReport({
  tubingInstruction,
  project,
  drillHole,
  generalInfo,
  subContractor,
  hydrogeologist,
  supervisor,
  rig,
  threadType,
  gravelSize,
  screenMaterials,
  tubingSizes,
}: MapTubingInstructionToReportParams): TubingInstructionReportModel {
  return {
    projectNo: project.projectId ?? "",
    wellNo: drillHole.holeId ?? "",

    // Grouped and to 2 decimals, as on General Info (TC-TUB-202).
    coordX: formatCoordinate(drillHole.x),
    coordY: formatCoordinate(drillHole.y),
    coordZ: formatCoordinate(drillHole.z),

    subContractor: subContractor?.name ?? "",

    topInfo: {
      description: "Хамгаалалтын яндан суулгах захиалга",
      // null, not 0: the sheet must distinguish "not entered" from a
      // genuine zero (TC-TUB-205, TC-TUB-217).
      diameterDn: generalInfo.nominalDiameterUpperCasing ?? null,

      /*
       * The OD is looked up from the nominal DN, as the masterfile does
       * in Completion_Instru!Q8 — DN 100 is OD 113.
       *
       * This used to be fed nominalDiameterLowerCasing, which is simply
       * another nominal size, so a string with the same DN top and
       * bottom printed its DN twice and the OD column was never an
       * outside diameter at all.
       */
      diameterOd: outsideDiameterForDn(
        generalInfo.nominalDiameterUpperCasing,
        tubingSizes,
      ),
      lowerDiameterDn: generalInfo.nominalDiameterLowerCasing ?? null,
      lowerDiameterOd: outsideDiameterForDn(
        generalInfo.nominalDiameterLowerCasing,
        tubingSizes,
      ),
      temperatureControl: tubingInstruction.temperatureControl ?? null,
      screenMaterial:
        screenMaterials.find((x) => x.id === generalInfo.screenMaterialId)
          ?.name ?? "",
      screenSlotMm: generalInfo.screenSlot ?? null,
      gravelSizeMm: gravelSize?.name ?? "",
      /*
       * The Centralize box fell back to the Temperature control value
       * when no count was saved, which showed 0 (TC-TUB-208). It stays
       * blank now, and the live General Info count is preferred over
       * the copy taken when the instruction was created (TC-TUB-207).
       */
      centralizerCount:
        generalInfo.numberOfCentraliser ??
        tubingInstruction.centralizerCount ??
        null,
      threadType: threadType?.name ?? "",
      rig: rig?.name ?? "",
    },

    diagram: {
      // Every blank diagram depth used to come out as 0 (TC-TUB-217).
      groundLevelDepth: tubingInstruction.groundLevelDepth ?? null,
      tubingTopDepth: tubingInstruction.tubingTopDepth ?? null,
      tubingBottomDepth: tubingInstruction.tubingBottomDepth ?? null,
      screenTopDepth: tubingInstruction.screenTopDepth ?? null,
      screenBottomDepth: tubingInstruction.screenBottomDepth ?? null,
      gravelTopDepth: tubingInstruction.gravelTopDepth ?? null,
      gravelBottomDepth: tubingInstruction.gravelBottomDepth ?? null,
      // Planned depth from General Info, never the realised collar depth.
      totalDepth: requestedDrillingDepth(generalInfo),
      waterLevelDepth: tubingInstruction.waterLevelDepth ?? null,
    },

    intervals: [...(tubingInstruction.intervals ?? [])].sort(
      (first, second) => first.sequence - second.sequence,
    ),

    // The footer shows the last successful save, falling back to creation for old rows.
    createdDate: formatInstructionFooterDate(
      tubingInstruction.modifiedDate ?? tubingInstruction.createdDate,
    ),
    hydrogeologist: employeeName(hydrogeologist),
    supervisor: employeeName(supervisor),
  };
}
