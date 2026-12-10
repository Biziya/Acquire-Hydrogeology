import { useTranslation } from "#shared/i18n/useTranslation.ts";

type Props = {
  boreholeX: number;
  boreholeBottomY: number;
  gravelPatternId: string;
  clayPatternId: string;
  cementPatternId: string;
  gelCementPatternId: string;
};

/** The four filling-material swatches under the completion diagram. */
export function DiagramLegend({
  boreholeX,
  boreholeBottomY,
  gravelPatternId,
  clayPatternId,
  cementPatternId,
  gelCementPatternId,
}: Props) {
  const { t } = useTranslation();

  return (
    <>
      <rect
        x={boreholeX - 65}
        y={boreholeBottomY + 35}
        width="14"
        height="14"
        fill={`url(#${gravelPatternId})`}
        stroke="#000"
      />

      <text
        x={boreholeX - 45}
        y={boreholeBottomY + 45}
        fontSize="9"
        fill="#000"
      >
        {t("sheet.gravel")}
      </text>

      <rect
        x={boreholeX + 65}
        y={boreholeBottomY + 35}
        width="14"
        height="14"
        fill={`url(#${clayPatternId})`}
        stroke="#000"
      />

      <text
        x={boreholeX + 85}
        y={boreholeBottomY + 45}
        fontSize="9"
        fill="#000"
      >
        {t("sheet.clay")}
      </text>

      <rect
        x={boreholeX - 65}
        y={boreholeBottomY + 54}
        width="14"
        height="14"
        fill={`url(#${cementPatternId})`}
        stroke="#000"
      />

      <text
        x={boreholeX - 45}
        y={boreholeBottomY + 65}
        fontSize="9"
        fill="#000"
      >
        {t("sheet.cement")}
      </text>

      <rect
        x={boreholeX + 65}
        y={boreholeBottomY + 54}
        width="14"
        height="14"
        fill={`url(#${gelCementPatternId})`}
        stroke="#000"
      />

      <text
        x={boreholeX + 85}
        y={boreholeBottomY + 65}
        fontSize="9"
        fill="#000"
      >
        {t("sheet.gelCement")}
      </text>
    </>
  );
}
