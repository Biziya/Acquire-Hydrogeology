import type { LithologyLayer } from "./types.ts";

export function doLayersOverlap(layersToCheck: LithologyLayer[]): boolean {
  for (let index = 1; index < layersToCheck.length; index += 1) {
    const previousLayer = layersToCheck[index - 1];
    const currentLayer = layersToCheck[index];

    const previousTo = previousLayer.toDepth ?? 0;
    const currentFrom = currentLayer.fromDepth ?? 0;

    if (currentFrom < previousTo) {
      return true;
    }
  }

  return false;
}

export function wrapSvgText(text: string, maxCharsPerLine: number): string[] {
  if (!text) return [""];

  const words = text.split(" ");
  const lines: string[] = [];

  let currentLine = "";

  words.forEach((word) => {
    const testLine = currentLine ? `${currentLine} ${word}` : word;

    if (testLine.length > maxCharsPerLine) {
      if (currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        lines.push(word);
        currentLine = "";
      }
    } else {
      currentLine = testLine;
    }
  });

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

// A layer with either depth still blank is mid-edit, not drawable. The
// null checks are explicit because Number(null) is 0, which would have
// silently drawn an unfinished layer from the surface.
export function validLithologyLayers(layers: LithologyLayer[]) {
  return layers
    .filter(
      (layer): layer is LithologyLayer & { fromDepth: number; toDepth: number } =>
        layer.fromDepth !== null &&
        layer.toDepth !== null &&
        Number.isFinite(layer.fromDepth) &&
        Number.isFinite(layer.toDepth) &&
        layer.toDepth > layer.fromDepth,
    )
    .sort((first, second) => first.fromDepth - second.fromDepth);
}

/** Every depth the log labels: the surface, the final depth and each layer boundary. */
export function lithologyDepthMarks(
  hasUsableScale: boolean,
  maxDepth: number,
  drawableLayers: { fromDepth: number; toDepth: number }[],
): number[] {
  return hasUsableScale
    ? Array.from(
        new Set<number>([
          0,
          maxDepth,
          ...drawableLayers.flatMap((layer) => [layer.fromDepth, layer.toDepth]),
        ]),
      ).sort((first, second) => first - second)
    : [];
}
