import type { TubeShape } from "#features/well-diagram/utils/casingEquipment.ts";

/**
 * A centraliser is a user-chosen attachment, not a property inferred from
 * proximity to a screen. Screen joints may carry one just like casing joints.
 */
export function canPlaceCentralizer(shape: TubeShape): boolean {
  return shape === "casing" || shape === "wideCasing" || shape === "screen";
}

/**
 * Keep a manual selection when changing between suitable joint types, but
 * do not leave an invisible centraliser on a cap, reducer or unknown item.
 */
export function centralizerAfterTypeChange(
  wasSelected: boolean,
  nextShape: TubeShape,
): boolean {
  return canPlaceCentralizer(nextShape) && wasSelected;
}
