import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
interface Props {
  totalIntervalLength: number;
}

export const TotalTubingLength = ({ totalIntervalLength }: Props) => {
  return (
    <>
      <text x="280" y="0" fontSize="13" fontWeight="600" fill="#000">
        <LocalizedText messageKey="ui.tubingLength" /></text>

      <rect
        x="280"
        y="5"
        width="82"
        height="30"
        fill="#ffffff"
        stroke="#000"
        strokeWidth="1.5"
      />

      <text
        x="320"
        y="24"
        textAnchor="middle"
        fontSize="12"
        fontWeight="800"
        fill="#000"
      >
        {totalIntervalLength.toFixed(2)} m
      </text>
    </>
  );
};
