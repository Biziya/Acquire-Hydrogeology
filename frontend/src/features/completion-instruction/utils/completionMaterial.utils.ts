import type {
  FillingMaterial,
  FillingMaterialMeasurement,
  FillingMaterialType,
} from "../types";
import type { FillingMaterialSpecMap } from "./fillingMaterialSpecs";
import { createId } from "#shared/utils/createId.ts";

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

/**
 * A blank material, carrying on from where the previous one stopped.
 *
 * The hole is filled from the bottom upwards, one zone resting on the
 * one below it, so a new zone begins at the top of the previous zone.
 * That is the "Bottom depth" box on the card.
 *
 * Mind the label-to-column mapping, which is deliberately crossed over
 * (see the inputs in CompletionMaterialCard): "Bottom depth" is the DEEPER end
 * and is stored in `toDepth`, while "Top depth" is the shallower end and
 * is stored in `fromDepth`. So the new card's From takes the previous
 * card's To, which in stored terms is `toDepth = previous.fromDepth`.
 *
 * `previousMaterial` is the one at the head of the list, because new
 * materials are prepended. A previous zone with no top depth entered
 * yet leaves the new From blank rather than seeding a guess.
 */
export function createDefaultMaterial(
  previousMaterial: FillingMaterial | undefined,
  materialType: FillingMaterialType,
  spec: NonNullable<FillingMaterialSpecMap[FillingMaterialType]>,
  firstMaterialBottomDepthM: number | null,
): FillingMaterial {
  return {
    id: createId(),
    materialType,
    nameMn: spec.nameMn,
    nameEn: spec.nameEn,
    fromDepth: null,
    toDepth: previousMaterial
      ? (previousMaterial.fromDepth ?? null)
      : firstMaterialBottomDepthM,
  };
}

export function formatDepth(value: number | null): string {
  return value === null ? "?" : value.toString();
}
