import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import type { MessageKey } from "#shared/i18n/messages/en.ts";
import { tubingFeedbackLabels } from "#shared/i18n/tubingFeedbackLabels.ts";
import { formatDepth } from "#shared/utils/format.ts";
import { isAboveGroundOutsideRange } from "../utils/tubingWarnings.ts";

const BOX_X = 280;

interface LengthBoxProps {
  /** Baseline of the heading; the box sits 5 px below it. */
  y: number;
  messageKey: MessageKey;
  value: number;
  fill: string;
  /** Offset of the value's baseline from the heading's. */
  valueOffset: number;
}

/** Heading plus boxed length (metres, 2 decimals) beside the tubing diagram. */
export const LengthBox = ({ y, messageKey, value, fill, valueOffset }: LengthBoxProps) => (
  <>
    <text x={BOX_X} y={y} fontSize="13" fontWeight="600" fill="#000">
      <LocalizedText messageKey={messageKey} /></text>

    <rect
      x={BOX_X}
      y={y + 5}
      width="82"
      height="30"
      fill={fill}
      stroke="#000"
      strokeWidth="1.5"
    />

    <text
      x={BOX_X + 40}
      y={y + valueOffset}
      textAnchor="middle"
      fontSize="12"
      fontWeight="800"
      fill="#000"
    >
      {value.toFixed(2)} m
    </text>
  </>
);

interface AboveGroundLengthProps {
  /** Signed, negative above the ground datum; NULL when not entered. */
  aboveGroundDepth: number | null;
}

export const AboveGroundLength = ({ aboveGroundDepth }: AboveGroundLengthProps) => {
  const { t, locale } = useTranslation();
  const startX = BOX_X;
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
