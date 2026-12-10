import type { GeneralInfo } from "../types/generalInfo.types";
import type { ReamingInstructionModel } from "../types/reamingInstruction.types";

import type {
  Diameter,
  Drillhole,
  Employee,
  Project,
  Rig,
  SubContractor,
} from "#shared/types/common.types.ts";

import {
  formatCoordinate,
  formatDepth,
  formatInchFraction,
  formatName,
  inchToMm,
} from "#shared/utils/format.ts";
import { employeeName } from "#shared/utils/employeeName.ts";
import { formatInstructionFooterDate } from "#shared/utils/instructionFooterDate.ts";

export function mapGeneralInfoToReamingInstruction(
  generalInfo: GeneralInfo,
  project: Project,
  drillHole: Drillhole,
  subContractor: SubContractor | null,
  hydrogeologist: Employee | null,
  rig: Rig | null,
  reamingDiameter: Diameter | null,
): ReamingInstructionModel {
  const reamingDiameterInch =
    reamingDiameter?.value ?? reamingDiameter?.label ?? "";

  return {
    projectNo: project.projectId ?? "",
    wellNo: drillHole.holeId ?? "",

    // Formatted the same way as every other sheet (TC-REAM-202).
    x: formatCoordinate(drillHole.x),
    y: formatCoordinate(drillHole.y),
    z: formatCoordinate(drillHole.z),

    contractor: formatName(subContractor?.name),

    workDescription: "Өрөмдлөгийн цооног өргөсгөх захиалга",

    rig: formatName(rig?.name),

    // 8 1/2, not 8.5 (TC-REAM-204).
    diameterInch: formatInchFraction(reamingDiameterInch),
    diameterMm: inchToMm(reamingDiameterInch),

    topDepth: "0.00",

    finalDepth: formatDepth(generalInfo.reamingDepthInstruction),

    legendLabel: "Өргөсгөл",

    /*
     * The sheet's own date: when General Info last changed, falling
     * back to when it was created. It used to fall back further, to
     * the project's start date, but HG_Project is gone - acQuire's
     * collar view gives a project code and nothing else - so a sheet
     * with neither date now prints blank rather than borrowing one
     * that was never about this sheet anyway.
     */
    date: formatInstructionFooterDate(generalInfo.modifiedDate ?? generalInfo.createdDate),

    hydrogeologist: formatName(employeeName(hydrogeologist)),
  };
}
