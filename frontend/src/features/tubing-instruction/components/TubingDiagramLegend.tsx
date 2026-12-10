import { useTranslation } from "#shared/i18n/useTranslation.ts";

interface Props {
  boreholeX: number;
  boreholeHeight: number;
  pvcPatternId: string;
  wellHeadCapPatternId: string;
  screenPatternId: string;
  bottomCapPatternId: string;
}

/** The four-swatch legend under the tubing diagram. */
export function TubingDiagramLegend({
  boreholeX,
  boreholeHeight,
  pvcPatternId,
  wellHeadCapPatternId,
  screenPatternId,
  bottomCapPatternId,
}: Props) {
  const { t } = useTranslation();

  return (
    <>
      {/* PVC хоолой/PVC Casing */}
      <rect
        x={boreholeX - 65}
        y={boreholeHeight + 45}
        width="14"
        height="14"
        fill={`url(#${pvcPatternId})`}
        stroke="#000"
      />

      <text
        x={boreholeX - 45}
        y={boreholeHeight + 55}
        fontSize="9"
        fill="#000"
      >
        {t("sheet.pvcCasing")}
      </text>
      {/* Замер / Seba Wellhead Cap */}
      <rect
        x={boreholeX + 65}
        y={boreholeHeight + 45}
        width="14"
        height="14"
        fill={`url(#${wellHeadCapPatternId})`}
        stroke="#000"
      />

      <text
        x={boreholeX + 85}
        y={boreholeHeight + 55}
        fontSize="9"
        fill="#000"
      >
        {t("sheet.wellheadCap")}
      </text>
      {/* Шүүр / Screen */}
      <rect
        x={boreholeX - 65}
        y={boreholeHeight + 64}
        width="14"
        height="14"
        fill={`url(#${screenPatternId})`}
        stroke="#000"
      />

      <text
        x={boreholeX - 45}
        y={boreholeHeight + 75}
        fontSize="9"
        fill="#000"
      >
        {t("sheet.screen")}
      </text>
      {/* Ёроолын таг / Bottom Cap */}
      <rect
        x={boreholeX + 65}
        y={boreholeHeight + 64}
        width="14"
        height="14"
        fill={`url(#${bottomCapPatternId})`}
        stroke="#000"
      />

      <text
        x={boreholeX + 85}
        y={boreholeHeight + 75}
        fontSize="9"
        fill="#000"
      >
        {t("sheet.bottomCap")}
      </text>
    </>
  );
}
