import { useTranslation } from "../../../i18n/useTranslation.ts";
import { tubingFeedbackLabels } from "../../../i18n/tubingFeedbackLabels.ts";
import { formatDepth } from "../../../utils/format";
import { isAboveGroundOutsideRange } from "../../../utils/tubingWarnings.ts";

interface Props {
  /** Signed, negative above the ground datum; NULL when not entered. */
  aboveGroundDepth: number | null;
}

export const AboveGroundLength = ({ aboveGroundDepth }: Props) => {
  const { t, locale } = useTranslation();
  const startX = 280;
  const startY = 100;
  const outsideRange = isAboveGroundOutsideRange(aboveGroundDepth);

  return (
    <>
      <text x={startX} y={startY} fontSize="13" fontWeight="600" fill="#000">
        {t("ui.aboveGround")}
      </text>
      <rect x={startX} y={startY + 5} width="82" height="30"
        fill="#ffffff" stroke={outsideRange ? "#dc2626" : "#000"} strokeWidth={outsideRange ? 2 : 1.5}
      />
      <text x={startX + 40} y={startY + 25} textAnchor="middle" fontSize="12" fontWeight="800"
        fill={outsideRange ? "#b91c1c" : "#000"}>
        {aboveGroundDepth === null ? "—" : `${formatDepth(aboveGroundDepth)} m`}
      </text>
      {outsideRange && (
        <g fill="#b91c1c" fontSize="8.5" fontWeight="700">
          <text x={startX} y={startY + 50}>{tubingFeedbackLabels[locale].aboveGroundOutside}</text>
          <text x={startX} y={startY + 61}>−1.00 m … −0.30 m</text>
        </g>
      )}
    </>
  );
};
