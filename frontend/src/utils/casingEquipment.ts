import type { CasingCaseType, CasingEquipment } from "../types/common.types";

/**
 * How a tubing interval should be drawn.
 *
 * This is a presentation concern and deliberately separate from the API's
 * `CasingCaseType`, which describes where a piece of equipment sits in the
 * well rather than what it looks like. The two vocabularies were previously
 * conflated: the diagrams switched on strings like "pvcCasing" that the API
 * never sends, so every interval fell through to the default branch.
 */
export type TubeShape =
  | "casing"
  | "wideCasing"
  | "screen"
  | "centraliser"
  | "bottomCap"
  | "headCap"
  | "unknown";

const SHAPE_BY_CASE_TYPE: Record<CasingCaseType, TubeShape> = {
  None: "unknown",
  UpperCasing: "casing",
  Crossover: "wideCasing",
  LowerCasing: "casing",
  Centraliser: "centraliser",
  Screen: "screen",
  BottomCap: "bottomCap",
  HeadCap: "headCap",
};

export function resolveTubeShape(
  casingEquipments: CasingEquipment[],
  tubeTypeId: string | null | undefined,
): TubeShape {
  if (!tubeTypeId) {
    return "unknown";
  }
  const equipment = casingEquipments.find((item) => item.id === tubeTypeId);

  if (!equipment) {
    return "unknown";
  }

  return SHAPE_BY_CASE_TYPE[equipment.caseType] ?? "unknown";
}

export function isScreenShape(shape: TubeShape): boolean {
  return shape === "screen";
}

export function isCasingShape(shape: TubeShape): boolean {
  return shape === "casing" || shape === "wideCasing";
}

export function getEquipmentLabel(
  casingEquipments: CasingEquipment[],
  tubeTypeId: string | null | undefined,
): string {
  const equipment = casingEquipments.find((item) => item.id === tubeTypeId);

  if (!equipment) {
    return "No tubing type selected";
  }

  return `${equipment.nameMn} / ${equipment.nameEn}`;
}
