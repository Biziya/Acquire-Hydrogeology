import { LocalizedText } from "../../../i18n/LocalizedText";
interface Props {
  totalScreenLength: number;
}

export const TotalSCreenLength = ({ totalScreenLength }: Props) => {
  const startX = 280;
  const startY = 50;

  return (
    <>
      <text x={startX} y={startY} fontSize="13" fontWeight="600" fill="#000">
        <LocalizedText messageKey="ui.screenLength" /></text>

      <rect
        x={startX}
        y={startY + 5}
        width="82"
        height="30"
        fill="#ccc"
        stroke="#000"
        strokeWidth="1.5"
      />

      <text
        x={startX + 40}
        y={startY + 25}
        textAnchor="middle"
        fontSize="12"
        fontWeight="800"
        fill="#000"
      >
        {totalScreenLength.toFixed(2)} m
      </text>
    </>
  );
};
