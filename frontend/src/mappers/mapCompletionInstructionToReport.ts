import type {
  Diameter,
  Drillhole,
  Employee,
  Project,
  Rig,
  Supplier,
  SubContractor,
  TubingSize,
} from "#shared/types/common.types.ts";

import type {
  CompletionInstructionModel,
  CompletionInstructionReportModel,
  FillingMaterial,
} from "../types/completionInstruction.types";

import type {
  TubingInstructionModel,
  TubingInterval,
} from "#features/tubing-instruction/types.ts";

import type { GeneralInfo } from "../types/generalInfo.types";
// Explicit extension: this module is imported by a .ts test.
import { formatCoordinate } from "#shared/utils/format.ts";
import {
  formatCasingDiameter,
  resolveCasingOdMm,
} from "../utils/casingDiameter.ts";
import { employeeName } from "#shared/utils/employeeName.ts";

type MapCompletionInstructionToReportParams = {
  completionInstruction: CompletionInstructionModel;
  tubingInstruction: TubingInstructionModel;

  project: Project;
  drillHole: Drillhole;

  subContractor: SubContractor | null;
  hydrogeologist: Employee | null;
  supervisor: Employee | null;

  rig: Rig | null;
  drillingDiameter: Diameter | null;
  casingDiameter: Diameter | null;

  generalInfo: GeneralInfo;
  suppliers?: Supplier[];
  tubingSizes: TubingSize[];
};

function formatDate(value: string | null | undefined): string {
  if (!value) {
    return "";
  }

  return value.split("T")[0];
}

/**
 * Litres per metre of a circular section - the volume one metre of that
 * diameter holds. 215.90 mm gives 37 L/m, 113 mm gives 10 L/m.
 */
function litresPerMetre(diameterMm: number): number {
  if (!diameterMm) {
    return 0;
  }

  const radiusM = diameterMm / 2000;

  return Math.PI * radiusM * radiusM * 1000;
}

function parseDiameterValue(diameter: Diameter | null): number {
  if (!diameter) {
    return 0;
  }

  const parsedValue = Number(diameter.value);

  if (!Number.isFinite(parsedValue)) {
    return 0;
  }

  // The diameters table stores drilling sizes in inches and casing sizes in
  // mm. The annulus calculation needs mm throughout.
  return diameter.unit === "inch"
    ? Math.round(parsedValue * 25.4 * 100) / 100
    : parsedValue;
}

function sortFillingMaterials(materials: FillingMaterial[]): FillingMaterial[] {
  return [...materials].sort(
    (first, second) => (first.fromDepth ?? 0) - (second.fromDepth ?? 0),
  );
}

function sortTubingIntervals(intervals: TubingInterval[]): TubingInterval[] {
  return [...intervals].sort(
    (first, second) => first.sequence - second.sequence,
  );
}

export function mapCompletionInstructionToReport({
  completionInstruction,
  tubingInstruction,

  project,
  drillHole,

  subContractor,
  hydrogeologist,
  supervisor,

  rig,
  drillingDiameter,
  casingDiameter,

  generalInfo,
  suppliers = [],
  tubingSizes,

}: MapCompletionInstructionToReportParams): CompletionInstructionReportModel {
  const fillingMaterials = sortFillingMaterials(
    completionInstruction.fillingMaterials ?? [],
  );

  const tubingIntervals = sortTubingIntervals(
    tubingInstruction.intervals ?? [],
  );

  const drilledDiameterMm = parseDiameterValue(drillingDiameter);

  /*
   * The casing's real outside diameter, for the L/m figure and for the
   * width of the casing in the diagram. The nominal size is a label,
   * not a measurement: a volume computed from DN 100 rather than its
   * 113 mm OD is out by about a quarter.
   *
   * The OD table moved to utils/casingDiameter.ts so the number and
   * the words printed beside it cannot disagree. The `casingDiameter`
   * reference row stays as a last resort; note that
   * CompletionInstructionPage passes null for it today.
   */
  const casingDiameterMm = resolveCasingOdMm(
    tubingInstruction.diameterDn,
    tubingInstruction.diameterOd,
    tubingSizes,
  );
  // Casing Diameter (generic diameter reference) may be nominal/inside;
  // it is not a verified OD and must not be used in volume calculations.
  void casingDiameter;

  /*
   * What the sheet prints: "DN 100 (113 mm)". The sheet used to show
   * the converted OD alone, so the reader had to know the table by
   * heart to tell which casing had been ordered.
   */
  const casingDiameterLabel = formatCasingDiameter(
    tubingInstruction.diameterDn,
    tubingInstruction.diameterOd,
    tubingSizes,
  );

  return {
    projectNo: project.projectId ?? "",
    wellNo: drillHole.holeId ?? "",
    // Grouped and to 2 decimals, as on General Info (TC-COM-202).
    coordX: formatCoordinate(drillHole.x),
    coordY: formatCoordinate(drillHole.y),
    coordZ: formatCoordinate(drillHole.z),
    contractor: subContractor?.name ?? "",
    topInfo: {
      workDescription: "Хайрган чигжээс ба цементлэх захиалга",
      drilledMm: drilledDiameterMm,
      drilledLm: Math.round(litresPerMetre(drilledDiameterMm)),
      casingMm: casingDiameterMm,
      casingLabel: casingDiameterLabel,
      casingLm: casingDiameterMm === null ? null : Math.round(litresPerMetre(casingDiameterMm)),
      rig: rig?.name ?? "",
    },

    diagramState: {
      // Completion follows the requested depth shown on the Drilling
      // Instruction, not the realised acQuire collar depth. Missing
      // requested depth must not silently fall back to an actual depth.
      groundLevelDepth: generalInfo.finalDepthInstruction ?? null,

      /*
       * The tubing instruction wins.
       *
       * HG_CompletionInstruction keeps its own copy of this depth, seeded
       * when the completion sheet was created. With that stored copy
       * taking precedence, editing the tubing instruction left the
       * completion sheet showing the old depth until the completion row
       * was recreated. The copy is now only a fallback, for a hole with
       * no tubing instruction at all.
       */
      tubingBottomDepth:
        tubingInstruction.tubingBottomDepth ??
        completionInstruction.tubingBottomDepth ??
        0,

      fillingMaterials,
      tubingIntervals,
    },

    tubingIntervals,
    materialSuppliers: {
      gravel: suppliers.find((s) => s.id === generalInfo.gravelSupplierId)?.name,
      clay: suppliers.find((s) => s.id === generalInfo.claySupplierId)?.name,
      cement: suppliers.find((s) => s.id === generalInfo.cemenetSupplierId)?.name,
      gelCement: suppliers.find((s) => s.id === generalInfo.gelCementSupplierId)?.name,
    },
    // The project no longer carries a date to fall back to.
    createdDate: formatDate(tubingInstruction.createdDate),
    hydrogeologist: employeeName(hydrogeologist),
    supervisor: employeeName(supervisor),
  };
}
