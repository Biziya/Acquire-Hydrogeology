import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";

interface PatternIds {
  sandPatternId: string;
  clayPatternId: string;
  redPatternId: string;
}

/** The sand, clay and mineralised-sand fills, for the log's <defs>. */
export function LithologyPatternDefs({
  sandPatternId,
  clayPatternId,
  redPatternId,
}: PatternIds) {
  return (
    <>
      <pattern
        id={sandPatternId}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
      >
        <rect width="6" height="6" fill="#ffd72a" />
        <circle cx="1.5" cy="1.5" r="0.7" fill="#000" />
        <circle cx="4.5" cy="4.5" r="0.7" fill="#000" />
      </pattern>

      <pattern
        id={clayPatternId}
        width="6"
        height="4"
        patternUnits="userSpaceOnUse"
      >
        <rect width="6" height="4" fill="#b9b9b9" />
        <line x1="0" y1="1" x2="6" y2="1" stroke="#000" strokeWidth="0.6" />
        <line x1="0" y1="3" x2="6" y2="3" stroke="#000" strokeWidth="0.6" />
      </pattern>

      <pattern
        id={redPatternId}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
      >
        <rect width="6" height="6" fill="#ff1f1f" />
        <circle cx="1.5" cy="1.5" r="0.7" fill="#000" />
        <circle cx="4.5" cy="4.5" r="0.7" fill="#000" />
      </pattern>
    </>
  );
}

/** The three-swatch legend under the log. */
export function LithologyLegend({
  sandPatternId,
  clayPatternId,
  redPatternId,
}: PatternIds) {
  return (
    <>
      <rect
        x="10"
        y="720"
        width="16"
        height="16"
        fill={`url(#${sandPatternId})`}
        stroke="#000"
        strokeWidth="1"
      />

      <text x="30" y="732" fontSize="10" fontStyle="italic" fill="#000">
        <LocalizedText messageKey="sheet.sand" /></text>

      <rect
        x="75"
        y="720"
        width="16"
        height="16"
        fill={`url(#${clayPatternId})`}
        stroke="#000"
        strokeWidth="1"
      />

      <text x="95" y="732" fontSize="10" fontStyle="italic" fill="#000">
        <LocalizedText messageKey="sheet.clay" /></text>

      <rect
        x="138"
        y="720"
        width="16"
        height="16"
        fill={`url(#${redPatternId})`}
        stroke="#000"
        strokeWidth="1"
      />

      <text x="158" y="732" fontSize="10" fontStyle="italic" fill="#000">
        <LocalizedText messageKey="ui.mineral" /></text>
    </>
  );
}
