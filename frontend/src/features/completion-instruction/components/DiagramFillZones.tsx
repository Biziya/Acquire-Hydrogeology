import { useTranslation } from "#shared/i18n/useTranslation.ts";

import type { FillingMaterial } from "../types";

import { MATERIAL_COLOUR } from "../utils/completionMaterial.utils";
import {
  BOREHOLE_FOOT_OVERHANG,
  DEPTH_BADGE_HEIGHT,
  type PlacedFillingMaterial,
} from "../utils/completionDiagramLayout.ts";

export type FillPatternIds = {
  sand: string;
  gravel: string;
  clay: string;
  cement: string;
  gelCement: string;
};

function getMaterialPattern(material: FillingMaterial, patternIds: FillPatternIds) {
  switch (material.materialType) {
    case "gravel":
      return `url(#${patternIds.gravel})`;
    case "clay":
      return `url(#${patternIds.clay})`;
    case "cement":
      return `url(#${patternIds.cement})`;
    case "gelCement":
      return `url(#${patternIds.gelCement})`;
    case "sand":
    default:
      return `url(#${patternIds.sand})`;
  }
}

type Props = {
  sortedMaterials: PlacedFillingMaterial[];
  deepestZoneBottomDepth: number;
  localDepthToY: (depth: number) => number;
  depthBadgeY: Map<string, number>;
  thicknessLabelY: Map<string, number>;
  boreholeX: number;
  boreholeWidth: number;
  boreholeBottomY: number;
  thicknessLineX: number;
  thicknessTextX: number;
  arrowMarkerId: string;
  patternIds: FillPatternIds;
};

/** Each filling zone: its band, name, boundary depth badge and thickness dimension. */
export function DiagramFillZones({
  sortedMaterials,
  deepestZoneBottomDepth,
  localDepthToY,
  depthBadgeY,
  thicknessLabelY,
  boreholeX,
  boreholeWidth,
  boreholeBottomY,
  thicknessLineX,
  thicknessTextX,
  arrowMarkerId,
  patternIds,
}: Props) {
  const { t, locale } = useTranslation();

  return (
    <>
      {sortedMaterials.map((material, index) => {
        const materialBelow = sortedMaterials[index + 1];
        const boundaryColour =
          MATERIAL_COLOUR[(materialBelow ?? material).materialType];
        const topDepth = Math.min(material.fromDepth, material.toDepth);
        const bottomDepth = Math.max(material.fromDepth, material.toDepth);

        const yTop = localDepthToY(topDepth);

        /*
         * The deepest zone runs to the foot of the borehole wall,
         * not just to the foot of the scale. The hole is filled
         * from its bottom upwards, so the lowest zone has to meet
         * the bottom of the hole as drawn.
         *
         * Only the deepest: every other zone stacks on the one
         * below it and must keep its own boundary.
         */
        const isDeepestZone = bottomDepth >= deepestZoneBottomDepth;

        const yBottom = isDeepestZone
          ? boreholeBottomY + BOREHOLE_FOOT_OVERHANG
          : localDepthToY(bottomDepth);

        const height = Math.max(yBottom - yTop, 2);

        return (
          <g key={material.id}>
            <rect
              x={boreholeX}
              y={yTop}
              width={boreholeWidth}
              height={height}
              fill={getMaterialPattern(material, patternIds)}
              stroke="#000"
              strokeWidth="0.8"
            />

            <line
              x1={boreholeX - 115}
              x2={boreholeX}
              y1={yTop}
              y2={yTop}
              stroke="#000"
              strokeWidth="0.8"
              strokeDasharray="4 3"
            />

            <text
              x={boreholeX - 105}
              y={yTop + height / 2 + 3}
              textAnchor="middle"
              fontSize={height < 16 ? "8" : "10"}
              fontWeight="900"
              fontStyle="italic"
              /*
               * Near-black, not red. Red reads as a warning on a
               * printed instruction, and these are simply the
               * material names. It also prints poorly in
               * greyscale, which is how the sheets are copied.
               */
              fill="#1f2937"
            >
              {locale === "fr"
                ? ((
                    {
                      gravel: t("sheet.gravel"),
                      clay: t("sheet.clay"),
                      cement: t("sheet.cement"),
                      gelCement: t("sheet.gelCement"),
                      sand: t("sheet.sand"),
                    } as Record<string, string>
                  )[material.materialType] ??
                  material.nameEn ??
                  t("sheet.unknownMaterial"))
                : locale === "mn"
                  ? material.nameMn ||
                    material.nameEn ||
                    t("sheet.unknownMaterial")
                  : material.nameEn ||
                    material.nameMn ||
                    t("sheet.unknownMaterial")}
            </text>

            {/* Each internal filling boundary has a depth badge; the very
                bottom is already labelled separately on the borehole foot. */}
            {!isDeepestZone && (
              <g>
                <line
                  x1={boreholeX + boreholeWidth}
                  y1={localDepthToY(bottomDepth)}
                  x2={boreholeX + boreholeWidth + 10}
                  y2={
                    (depthBadgeY.get(material.id) ?? yBottom) +
                    DEPTH_BADGE_HEIGHT / 2
                  }
                  stroke={boundaryColour.stroke}
                  strokeWidth="0.8"
                />
                <rect
                  x={boreholeX + boreholeWidth + 10}
                  y={depthBadgeY.get(material.id) ?? yBottom}
                  width={46}
                  height={DEPTH_BADGE_HEIGHT}
                  rx="2"
                  fill={boundaryColour.fill}
                  stroke={boundaryColour.stroke}
                  strokeWidth="0.75"
                />

                <text
                  x={boreholeX + boreholeWidth + 33}
                  y={(depthBadgeY.get(material.id) ?? yBottom) + 12}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={boundaryColour.text}
                >
                  {bottomDepth.toFixed(2)}
                </text>
              </g>
            )}

            {/* Thickness stays left of the borehole, between material names
                and the casing drawing. No right-side thickness guide lines. */}
            <g>
              <line
                x1={thicknessLineX}
                y1={yTop}
                x2={thicknessLineX}
                y2={yBottom}
                stroke="#0f172a"
                strokeWidth="1"
                markerStart={`url(#${arrowMarkerId})`}
                markerEnd={`url(#${arrowMarkerId})`}
              />
              {Math.abs(
                (thicknessLabelY.get(material.id) ??
                  yTop + height / 2 + 3) -
                  (yTop + height / 2 + 3),
              ) > 5 && (
                <line
                  x1={thicknessLineX + 2}
                  y1={yTop + height / 2}
                  x2={thicknessTextX - 1}
                  y2={
                    (thicknessLabelY.get(material.id) ??
                      yTop + height / 2 + 3) - 3
                  }
                  stroke="#64748b"
                  strokeWidth="0.65"
                />
              )}
              <text
                x={thicknessTextX}
                y={
                  thicknessLabelY.get(material.id) ?? yTop + height / 2 + 3
                }
                fontSize="10"
                fontWeight="700"
                fill="#0f172a"
              >
                {(bottomDepth - topDepth).toFixed(2)}
              </text>
            </g>
          </g>
        );
      })}
    </>
  );
}
