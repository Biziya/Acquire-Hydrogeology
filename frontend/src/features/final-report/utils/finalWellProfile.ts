import type { FillingMaterial } from "../../../types/completionInstruction.types";
import type { ZoneBoundaries } from "./zoneBoundaries";

/** Apply logged WellCAD limits to the Final Report drawing without mutating
 * Completion Instruction. Cement at the surface and the deeper cement plug
 * share materialType="cement"; WellCAD's cementPlugTop refers ONLY to the
 * deeper plug, never the surface cement/apron (typically 0-5 m).
 */
export function finalWellProfileMaterials(
  materials: readonly FillingMaterial[],
  boundaries: ZoneBoundaries,
  finalDepthM: number | null,
): FillingMaterial[] {
  const cementIndices = materials
    .map((material, index) => ({ material, index }))
    .filter(({ material }) => material.materialType === "cement")
    .sort((a, b) =>
      Math.min(a.material.fromDepth ?? Infinity, a.material.toDepth ?? Infinity) -
      Math.min(b.material.fromDepth ?? Infinity, b.material.toDepth ?? Infinity),
    );

  // If there are two cement layers, the shallower one is the head cement.
  // With a single cement layer starting at ground level, it is also head
  // cement; otherwise it is the deeper cement plug.
  const plugCementIndex = cementIndices.length > 1
    ? cementIndices[cementIndices.length - 1].index
    : cementIndices.length === 1 &&
        Math.min(
          cementIndices[0].material.fromDepth ?? Infinity,
          cementIndices[0].material.toDepth ?? Infinity,
        ) > 0
      ? cementIndices[0].index
      : -1;

  return materials.map((material, index) => {
    // There is no logged WellCAD boundary for surface/head cement. Retain
    // its instruction depth rather than overwriting it with plug values.
    if (material.materialType === "cement" && index !== plugCementIndex) {
      return { ...material };
    }

    let top = material.fromDepth;
    let bottom = material.toDepth;
    switch (material.materialType) {
      case "gelCement":
        bottom = boundaries.cementPlugTop ?? bottom;
        break;
      case "cement":
        top = boundaries.cementPlugTop ?? top;
        bottom = boundaries.clayTop ?? bottom;
        break;
      case "clay":
        top = boundaries.clayTop ?? top;
        bottom = boundaries.gravelTop ?? bottom;
        break;
      case "gravel":
        top = boundaries.gravelTop ?? top;
        bottom = finalDepthM ?? bottom;
        break;
      default:
        break;
    }

    // Invalid/incomplete measurements must not produce invented zones.
    if (top === null || bottom === null || top < 0 || bottom <= top) {
      return { ...material };
    }
    return { ...material, fromDepth: top, toDepth: bottom };
  });
}
