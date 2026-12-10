import type {
  FillingMaterial,
  FillingMaterialMeasurement,
  FillingMaterialType,
} from "../../types/completionInstruction.types";

export type NormalizedFillingMaterial = FillingMaterial & {
  fromDepth: number;
  toDepth: number;
  topDepth: number;
  bottomDepth: number;
  intervalLength: number;
};

export function normalizeMaterialDepth(
  material: FillingMaterial,
): NormalizedFillingMaterial | null {
  if (material.fromDepth === null || material.toDepth === null) {
    return null;
  }

  const topDepth = Math.min(material.fromDepth, material.toDepth);

  const bottomDepth = Math.max(material.fromDepth, material.toDepth);

  return {
    ...material,
    fromDepth: material.fromDepth,
    toDepth: material.toDepth,
    topDepth,
    bottomDepth,
    intervalLength: bottomDepth - topDepth,
  };
}

export function normalizeMaterials(
  materials: FillingMaterial[],
): NormalizedFillingMaterial[] {
  return materials
    .map(normalizeMaterialDepth)
    .filter(
      (material): material is NormalizedFillingMaterial => material !== null,
    );
}

export type FillingMaterialValidationError = {
  materialId: string;
  message: string;
};

type ValidateFillingMaterialsParams = {
  materials: FillingMaterial[];
  minFillDepth: number;
  maxFillDepth: number;
};

export function validateFillingMaterials({
  materials,
  minFillDepth,
  maxFillDepth,
}: ValidateFillingMaterialsParams): FillingMaterialValidationError[] {
  const errors: FillingMaterialValidationError[] = [];

  /*
   * Report missing depth values separately because they cannot
   * be normalized or displayed correctly in the diagram.
   */
  for (const material of materials) {
    if (material.fromDepth === null || material.toDepth === null) {
      errors.push({
        materialId: material.id,
        message: "Both From depth and To depth are required.",
      });
    }
  }

  const normalized = normalizeMaterials(materials).sort(
    (first, second) => first.topDepth - second.topDepth,
  );

  for (const material of normalized) {
    if (material.intervalLength <= 0) {
      errors.push({
        materialId: material.id,
        message: "Material interval must have a depth range.",
      });
    }

    if (material.topDepth < minFillDepth) {
      errors.push({
        materialId: material.id,
        message:
          `Top depth cannot be above minimum fill depth ` + `${minFillDepth}m.`,
      });
    }

    if (material.bottomDepth > maxFillDepth) {
      errors.push({
        materialId: material.id,
        message:
          `Bottom depth cannot be deeper than maximum fill depth ` +
          `${maxFillDepth}m.`,
      });
    }
  }

  for (let index = 0; index < normalized.length - 1; index += 1) {
    const current = normalized[index];
    const next = normalized[index + 1];

    const hasOverlap = current.bottomDepth > next.topDepth;

    if (hasOverlap) {
      errors.push({
        materialId: current.id,
        message: `${current.nameEn} overlaps with ` + `${next.nameEn}.`,
      });

      errors.push({
        materialId: next.id,
        message: `${next.nameEn} overlaps with ` + `${current.nameEn}.`,
      });
    }
  }

  return errors;
}

export function getMaterialTableTheme(materialName: string) {
  const name = materialName.toLowerCase();

  if (name.includes("gravel")) {
    return {
      wrapper: "border-orange-500",
      header: "bg-orange-100 text-orange-900",
      stripe: "bg-orange-500",
    };
  }

  if (name.includes("clay")) {
    return {
      wrapper: "border-green-500",
      header: "bg-green-100 text-green-900",
      stripe: "bg-green-500",
    };
  }

  if (name.includes("gel")) {
    return {
      wrapper: "border-sky-500",
      header: "bg-sky-100 text-sky-900",
      stripe: "bg-sky-500",
    };
  }

  if (name.includes("cement")) {
    return {
      wrapper: "border-slate-500",
      header: "bg-slate-200 text-slate-900",
      stripe: "bg-slate-500",
    };
  }

  if (name.includes("sand")) {
    return {
      wrapper: "border-amber-500",
      header: "bg-amber-100 text-amber-900",
      stripe: "bg-amber-500",
    };
  }

  return {
    wrapper: "border-slate-400",
    header: "bg-white text-black",
    stripe: "bg-slate-400",
  };
}

import type { FillingMaterialSpecMap } from "../../utils/fillingMaterialSpecs";

export const MATERIAL_COLOUR: Record<
  FillingMaterialType,
  { fill: string; stroke: string; text: string }
> = {
  gravel: { fill: "#fdba74", stroke: "#c2410c", text: "#431407" },
  clay: { fill: "#86efac", stroke: "#15803d", text: "#052e16" },
  cement: { fill: "#d4d4d8", stroke: "#52525b", text: "#18181b" },
  gelCement: { fill: "#93c5fd", stroke: "#1d4ed8", text: "#172554" },
  sand: { fill: "#fde68a", stroke: "#78350f", text: "#0f172a" },
};

/** Geometry of the diagram's borehole, in SVG units of its own viewBox. */
export const DIAGRAM_TOP_Y = 80; // boreholeY 20 + the g transform's 60
export const DIAGRAM_HEIGHT = 630;

/**
 * Theoretical fill for one material interval.
 *
 * Volume is the annulus between the drilled hole and the casing over the
 * interval. Written here as pi * (rHole^2 - rCasing^2) * length, which is the
 * same figure as the workbook's (pi/4) * (Dh^2 - Dc^2) * length.
 *
 * The Caliper column is the volume the hole ACTUALLY had over the same
 * interval, from the stored caliper log. It used to be hard-coded null
 * because no caliper log was persisted; now that one is, the column
 * fills in — but only for a hole that has an import. Without one it
 * stays null rather than 0, since a zero would read as a real
 * measurement of nothing rather than as "not known".
 *
 * The Completion column is still null: nothing records what was
 * actually placed per material, only the totals on the completion log.
 */
export function buildMaterialMeasurement(
  material: NormalizedFillingMaterial,
  holeDiameterMm: number,
  casingDiameterMm: number,
  /** Litres the caliper measured over this material's interval. */
  caliperVolumeLitres: number | null,
  specs: FillingMaterialSpecMap,
  casingBottomDepthM: number | null = null,
): FillingMaterialMeasurement | null {
  const properties = specs[material.materialType];

  if (!properties || !holeDiameterMm || material.intervalLength <= 0) {
    return null;
  }

  const holeRadiusM = holeDiameterMm / 2000;
  const casingRadiusM = (casingDiameterMm || 0) / 2000;

  const annulusAreaM2 =
    Math.PI * (holeRadiusM * holeRadiusM - casingRadiusM * casingRadiusM);

  if (annulusAreaM2 <= 0) {
    return null;
  }

  // Below the real casing shoe, the fill occupies the full borehole.
  const casingLengthM = Math.max(
    Math.min(material.bottomDepth, casingBottomDepthM ?? material.bottomDepth) - material.topDepth,
    0,
  );
  const holeAreaM2 = Math.PI * holeRadiusM * holeRadiusM;
  const casingAreaM2 = Math.PI * casingRadiusM * casingRadiusM;
  const volumeM3 = holeAreaM2 * material.intervalLength - casingAreaM2 * casingLengthM;
  const weightKg = volumeM3 * properties.kgPerCubicMetre;

  /*
   * The caliper weight and bag count follow from its volume the same
   * way the theoretical ones follow from theirs, so a washed-out hole
   * shows the extra material it will actually need.
   */
  const caliperWeightKg =
    caliperVolumeLitres === null
      ? null
      : (caliperVolumeLitres / 1000) * properties.kgPerCubicMetre;

  return {
    volumeTheoretical: Number((volumeM3 * 1000).toFixed(1)),
    volumeCaliper:
      caliperVolumeLitres === null
        ? null
        : Number(caliperVolumeLitres.toFixed(1)),
    volumeCompletion: null,
    volumeMeasurementUnit: "l",

    weightTheoretical: Math.round(weightKg),
    weightCaliper:
      caliperWeightKg === null ? null : Math.round(caliperWeightKg),
    weightCompletion: null,
    weightMeasurementUnit: "kg",

    bagTheoretical: Math.ceil(weightKg / properties.kgPerBag),
    bagCaliper:
      caliperWeightKg === null
        ? null
        : Math.ceil(caliperWeightKg / properties.kgPerBag),
    bagCompletion: null,
    bagSize: properties.kgPerBag,
    bagMeasurementUnit: "bag",
  };
}

/**
 * Builds the depth-to-pixel scale. Lifted out of the diagram so the material
 * tables can use the identical scale - two private copies would drift the
 * moment either component changed its geometry.
 */
export function createDepthScale(maxDepth: number) {
  const safeMaxDepth = maxDepth > 0 ? maxDepth : 1;

  return (depth: number) =>
    DIAGRAM_TOP_Y + (depth / safeMaxDepth) * DIAGRAM_HEIGHT;
}
