import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useId } from "react";
import type { DrillingInstructionModel } from "../../types/drillingInstruction.types";

interface Props {
  data: DrillingInstructionModel;
}

export function BoreholeInstructionDiagram({ data }: Props) {
  const { t } = useTranslation();
  const reactId = useId();
  const patternId = `brown-drilling-pattern-${reactId.replace(/:/g, "")}`;

  // Change only these values later to move the whole drawing
  const startX = 30;
  const startY = 0;

  return (
    <div className="h-[820px] w-[370px]">
      <svg
        viewBox="0 0 370 820"
        className="h-full w-full"
        role="img"
        aria-label={t("ui.drillingInstructionBoreholeDiagram")}
      >
        <defs>
          <pattern
            id={patternId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
          >
            <rect width="8" height="8" fill="#b9824f" />
            <circle cx="2" cy="2" r="1" fill="#4b2a14" />
            <circle cx="6" cy="4" r="1" fill="#4b2a14" />
            <circle cx="3" cy="7" r="1" fill="#4b2a14" />
          </pattern>
        </defs>

        <g transform={`translate(${startX} ${startY})`}>
          {/* Ground line */}
          <line
            x1="20"
            y1="70"
            x2="282"
            y2="70"
            stroke="#000"
            strokeWidth="3"
          />

          {/* Top depth box */}
          <rect
            x="190"
            y="48"
            width="60"
            height="22"
            fill="#ffffff"
            stroke="#000"
            strokeWidth="2"
          />

          <text
            x="220"
            y="63"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#000"
          >
            {data.topDepth}
          </text>

          {/* Main drilling column */}
          <rect
            x="130"
            y="70"
            width="40"
            height="630"
            fill={`url(#${patternId})`}
            stroke="#000"
            strokeWidth="2"
          />

          {/* Bottom marker lines */}
          <line
            x1="82"
            y1="700"
            x2="282"
            y2="700"
            stroke="#008060"
            strokeWidth="3"
          />

          <line
            x1="168"
            y1="700"
            x2="280"
            y2="700"
            stroke="#000"
            strokeWidth="3"
            strokeDasharray="8 7"
          />

          <rect x="140" y="698" width="28" height="3" fill="#000" />

          {/* Final depth label */}
          <text
            x="26"
            y="640"
            fontSize="11"
            fontStyle="italic"
            fontWeight="700"
            fill="#008060"
          >
            {t("sheet.finalDepth")}
          </text>

          <text
            x="26"
            y="660"
            fontSize="11"
            fontStyle="italic"
            fontWeight="700"
            fill="#000"
          >
            <LocalizedText messageKey="ui.finalDepth2" /></text>

          <rect
            x="22"
            y="664"
            width="88"
            height="36"
            fill="#ffffff"
            stroke="#008060"
            strokeWidth="3"
          />

          <text
            x="66"
            y="688"
            textAnchor="middle"
            fontSize="16"
            fontWeight="800"
            fill="#000"
          >
            {data.finalDepth}
          </text>

          {/* Legend */}
          <rect
            x="215"
            y="720"
            width="16"
            height="16"
            fill={`url(#${patternId})`}
            stroke="#000"
            strokeWidth="1"
          />

          <text x="235" y="732" fontSize="10" fontStyle="italic" fill="#000">
            {data.legendLabel}
          </text>
        </g>
      </svg>
    </div>
  );
}
