import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";

import type { CompletionInstructionDiagramState } from "../types";

/*
 * Where each material's two-line name goes.
 *
 * The labels used to be centred in their own zone, at
 * `yTop + height / 2`. A thin zone is shorter than the label pair, so
 * the text spilled past its band and collided with the neighbour's -
 * Cement d1.8 and Clay printed on top of each other whenever their
 * zones were a few metres thick.
 *
 * Laid out in one pass instead: start at the zone's centre, then push
 * down far enough to clear the label above. A per-zone calculation
 * cannot do this, because each one has to know where the previous
 * label ended up.
 */
const LABEL_DEPTH_Y = 30;

/** Depth/Thickness column headings, the 0 m label and the ground line. */
export function DiagramDepthHeader({
  boreholeX,
  boreholeWidth,
  boreholeY,
  thicknessLineX,
}: {
  boreholeX: number;
  boreholeWidth: number;
  boreholeY: number;
  thicknessLineX: number;
}) {
  return (
    <>
      {/* Ground line & text */}
      <text
        x={boreholeX + boreholeWidth + 33}
        y={boreholeY - LABEL_DEPTH_Y}
        textAnchor="middle"
        fontSize="9"
        fontWeight="700"
        fill="#334155"
      >
        <LocalizedText messageKey="ui.depth" />
      </text>

      <text
        x={thicknessLineX}
        y={boreholeY - LABEL_DEPTH_Y}
        textAnchor="middle"
        fontSize="9"
        fontWeight="700"
        fill="#334155"
      >
        <LocalizedText messageKey="ui.thickness" />
      </text>
      <text
        x={boreholeX - 35}
        y={boreholeY - 4}
        textAnchor="middle"
        fontSize="13"
        fontWeight="800"
        fill="#000"
      >
        0
      </text>

      <line
        x1={boreholeX - 45}
        y1={boreholeY}
        x2={boreholeX + 107}
        y2={boreholeY}
        stroke="#000"
        strokeWidth="2"
      />
    </>
  );
}

/** The 0.30 m concrete apron, drawn schematically above ground. */
export function DiagramConcreteApron({
  boreholeX,
  boreholeWidth,
  boreholeY,
}: {
  boreholeX: number;
  boreholeWidth: number;
  boreholeY: number;
}) {
  return (
    <g aria-label="Concrete apron, 0.30 metres high">
      <rect
        x={boreholeX - 11}
        y={boreholeY - 6}
        width={boreholeWidth + 22}
        height={6}
        fill="#a3a3a3"
        stroke="#1f2937"
        strokeWidth="1.3"
      />
      <line
        x1={boreholeX - 11}
        y1={boreholeY - 6}
        x2={boreholeX + boreholeWidth + 11}
        y2={boreholeY - 6}
        stroke="#475569"
        strokeWidth="1.3"
      />
      {/* Place the apron height below the Depth heading, without overlapping it. */}
      <text
        x={boreholeX + boreholeWidth + 45}
        y={boreholeY - 2}
        textAnchor="middle"
        fontSize="8"
        fontWeight="700"
        fill="#334155"
      >
        Concrete apron
      </text>
    </g>
  );
}

/** The tubing-bottom and ground-level lines and depths at the foot of the hole. */
export function DiagramDepthFoot({
  diagram,
  boreholeX,
  boreholeBottomY,
}: {
  diagram: CompletionInstructionDiagramState;
  boreholeX: number;
  boreholeBottomY: number;
}) {
  return (
    <>
      {/* Bottom ground line & text */}

      {diagram.groundLevelDepth !== null &&
        Math.abs(diagram.tubingBottomDepth - diagram.groundLevelDepth) >
          0.005 && (
          <line
            x1={boreholeX - 45}
            y1={boreholeBottomY}
            x2={boreholeX + 20}
            y2={boreholeBottomY}
            stroke="#000"
            strokeWidth="2"
            strokeDasharray="6 3"
          />
        )}

      {diagram.groundLevelDepth !== null &&
        Math.abs(diagram.tubingBottomDepth - diagram.groundLevelDepth) >
          0.005 && (
          <text
            x={boreholeX - 35}
            y={boreholeBottomY - 5}
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill="#000"
          >
            {diagram.tubingBottomDepth}
          </text>
        )}

      <line
        x1={boreholeX - 45}
        y1={boreholeBottomY + 10}
        x2={boreholeX + 20}
        y2={boreholeBottomY + 10}
        stroke="#000"
        strokeWidth="2"
      />

      {diagram.groundLevelDepth !== null && (
        <text
          x={boreholeX - 35}
          y={boreholeBottomY + 25}
          textAnchor="middle"
          fontSize="13"
          fontWeight="800"
          fill="#000"
        >
          {diagram.groundLevelDepth}
        </text>
      )}
    </>
  );
}
