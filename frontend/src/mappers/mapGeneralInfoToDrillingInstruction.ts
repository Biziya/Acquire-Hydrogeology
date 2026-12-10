// src/mappers/mapGeneralInfoToDrillingInstruction.ts

import type { GeneralInfo } from "../types/generalInfo.types";
import type { DrillingInstructionModel } from "../types/drillingInstruction.types";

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
import { requestedDrillingDepth } from "#shared/utils/instructionDepth.ts";
import { formatInstructionFooterDate } from "#shared/utils/instructionFooterDate.ts";

export function mapGeneralInfoToDrillingInstruction(
  generalInfo: GeneralInfo,
  project: Project,
  drillHole: Drillhole,
  subContractor: SubContractor | null,
  hydrogeologist: Employee | null,
  rig: Rig | null,
  diameter: Diameter | null,
): DrillingInstructionModel {
  const diameterValue = diameter?.value ?? "";

  return {
    projectNo: project.projectId,
    wellNo: drillHole.holeId,

    /*
     * Coordinates were passed through raw, so this sheet showed
     * 421171.5 while General Info showed 421,171.50 for the same hole
     * (TC-DRIL-202).
     */
    x: formatCoordinate(drillHole.x),
    y: formatCoordinate(drillHole.y),
    z: formatCoordinate(drillHole.z),

    contractor: formatName(subContractor?.name),
    workDescription: "Хамгаалалтын яндан суулгах захиалга",
    rig: formatName(rig?.name),

    /*
     * The driller reads 4 3/4", not 4.75. The stored decimal was being
     * printed verbatim while General Info showed the fraction, so one
     * hole appeared to have two different bits (TC-DRIL-204).
     */
    diameterInch: formatInchFraction(diameterValue),
    diameterMm: inchToMm(diameterValue),

    topDepth: "0.00",

    /*
     * Requested depth comes from General Info. The collar's MaxDepth is
     * realised drilling depth and must not replace this instruction.
     */
    finalDepth: formatDepth(requestedDrillingDepth(generalInfo)),

    legendLabel: "Буталгаат",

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
