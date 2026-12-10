import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useId } from "react";
import type {
  TubingDiagramState,
  TubingInterval,
} from "../../types/tubingInstruction.types";
import type { CasingEquipment } from "#shared/types/common.types.ts";
import { isScreenShape, resolveTubeShape } from "#features/well-diagram/utils/casingEquipment.ts";
import {
  buildCasingSegments,
  referenceDiameterOf,
  screenCallouts,
} from "#features/well-diagram/utils/casingString.ts";
import { CasingString } from "#features/well-diagram/components/CasingString.tsx";
import type { ScreenCallout } from "#features/well-diagram/utils/casingString.ts";
import {
  SandPattern,
  PvcPattern,
  BottomCapPattern,
  FilterPattern,
  WellHeadCapPattern,
} from "#features/well-diagram/components/DiagramPatterns.tsx";

import { tubingDiagramGeometry } from "../../utils/tubingDiagramGeometry.ts";
import { TotalTubingLength } from "./helpers/TotalTubingLength";
import { TotalScreenLength } from "./helpers/TotalScreenLength";
import { AboveGroundLength } from "./helpers/AboveGroundLength";
import { aboveGroundDepth } from "../../utils/tubingWarnings.ts";

interface Props {
  diagram: TubingDiagramState;
  intervals: TubingInterval[];
  casingEquipments: CasingEquipment[];
}

export function TubingInstructionDiagram({
  intervals,
  diagram,
  casingEquipments,
}: Props) {
  const { t } = useTranslation();
  function getTubeShape(tubeTypeId: string | null | undefined) {
    return resolveTubeShape(casingEquipments, tubeTypeId);
  }

  function isScreenTube(tubeTypeId: string | null | undefined): boolean {
    return isScreenShape(getTubeShape(tubeTypeId));
  }
  const reactId = useId();
  const safeId = reactId.replace(/:/g, "");

  const startX = 0;
  const startY = 65;

  const sandPatternId = `sand-pattern-${safeId}`;
  const pvcPatternId = `pvc-pattern-${safeId}`;
  const wellHeadCapPatternId = `well-head-pattern-${safeId}`;
  const screenPatternId = `screen-pattern-${safeId}`;
  const bottomCapPatternId = `bottom-cap-pattern-${safeId}`;

  const boreholeX = 75;
  const boreholeY = 20;
  const boreholeWidth = 62;
  const boreholeHeight = 665;
  const boreholeBottomY = boreholeY + boreholeHeight;
  const tubingX = boreholeX + 19;
  const tubingWidth = 24;

  const totalIntervalLength = intervals.reduce(
    (sum, row) => sum + row.length,
    0,
  );

  const totalScreenLength = intervals
    .filter((row) => isScreenTube(row.tubeTypeId))
    .reduce((sum, row) => sum + row.length, 0);

  // The requested hole bottom is the physical bottom of this drawing.
  // Place the tubing shoe at its entered depth on that same scale: when
  // both depths equal 170 m they touch; at 160/170 m a 10 m gap remains.
  const geometry = tubingDiagramGeometry({
    tubingBottomDepth: diagram?.tubingBottomDepth,
    requestedDepth: diagram?.totalDepth,
    totalIntervalLength,
    boreholeY,
    boreholeHeight,
  });

  const aboveGround = aboveGroundDepth(
    totalIntervalLength,
    diagram?.tubingBottomDepth ?? null,
  );

  // The shared renderer stacks from its supplied bottom point, so give
  // it the actual shoe position and the corresponding scaled height.
  // This leaves the Completion sheet's drawing untouched.
  const segments = buildCasingSegments({
    intervals,
    casingEquipments,
    tubingBottomDepth: geometry.stringBottomDepth,
    boreholeBottomY: geometry.stringBottomY,
    boreholeHeight: geometry.stringHeight,
  });

  const referenceDiameter = referenceDiameterOf(intervals);
  const callouts = screenCallouts(segments);

  function formatMeter(value: number) {
    return `${value.toFixed(2)} m`;
  }

  // Screen boundaries and reducers share the SAME right-hand label lane.
  // Place them together so neither screen boxes nor reducer text can collide.
  const METER_BOX_HEIGHT = 26;
  const METER_BOX_WIDTH = 70;
  const LABEL_GAP = 5;
  const LABEL_LEFT = tubingX + tubingWidth + 40;
  const LEADER_ELBOW_X = tubingX + tubingWidth + 25;
  const MAX_LABEL_BOTTOM = boreholeBottomY + 13;
  const MIN_LABEL_TOP = boreholeY - 4;

  type LabelItem = {
    key: string;
    anchorY: number;
    height: number;
    preferredTop: number;
  };

  const screenItems: LabelItem[] = callouts.map((callout, index) => ({
    key: `screen-${index}`,
    anchorY: callout.y,
    height: METER_BOX_HEIGHT,
    preferredTop: callout.y - METER_BOX_HEIGHT / 2,
  }));
  const reducerSegments = segments.filter((segment) => segment.shape === "wideCasing");
  const reducerItems: LabelItem[] = reducerSegments.map((segment) => ({
    key: `reducer-${segment.row.id}`,
    anchorY: segment.y,
    height: 17,
    preferredTop: segment.y - 8.5,
  }));

  const orderedLabels = [...screenItems, ...reducerItems].sort(
    (first, second) => first.anchorY - second.anchorY || first.key.localeCompare(second.key),
  );

  // First fit in depth order, then shift the entire group back inside the
  // drawable extent. A second reverse pass keeps the last item in range.
  const positionsOfLabels: number[] = [];
  for (const label of orderedLabels) {
    const previous = orderedLabels[positionsOfLabels.length - 1];
    const bottomOfPrevious = previous
      ? positionsOfLabels[positionsOfLabels.length - 1] + previous.height + LABEL_GAP
      : MIN_LABEL_TOP;
    positionsOfLabels.push(Math.max(label.preferredTop, bottomOfPrevious));
  }
  if (orderedLabels.length > 0) {
    const lastIndex = orderedLabels.length - 1;
    const excess = positionsOfLabels[lastIndex] + orderedLabels[lastIndex].height - MAX_LABEL_BOTTOM;
    if (excess > 0) {
      positionsOfLabels[lastIndex] -= excess;
      for (let index = lastIndex - 1; index >= 0; index -= 1) {
        positionsOfLabels[index] = Math.min(
          positionsOfLabels[index],
          positionsOfLabels[index + 1] - orderedLabels[index].height - LABEL_GAP,
        );
      }
      if (positionsOfLabels[0] < MIN_LABEL_TOP) {
        const shift = MIN_LABEL_TOP - positionsOfLabels[0];
        for (let index = 0; index <= lastIndex; index += 1) {
          positionsOfLabels[index] += shift;
        }
      }
    }
  }
  const labelTops = new Map(orderedLabels.map((label, index) => [label.key, positionsOfLabels[index]]));

  function labelLeader(anchorY: number, targetY: number, color: string) {
    return (
      <path
        d={`M ${tubingX + tubingWidth + 13} ${anchorY} H ${LEADER_ELBOW_X} V ${targetY} H ${LABEL_LEFT}`}
        fill="none"
        stroke={color}
        strokeWidth="0.9"
      />
    );
  }

  function renderMeterBox(callout: ScreenCallout) {
    const index = callouts.indexOf(callout);
    const top = labelTops.get(`screen-${index}`) ?? callout.y - METER_BOX_HEIGHT / 2;
    const targetY = top + METER_BOX_HEIGHT / 2;
    return (
      <g>
        {labelLeader(callout.y, targetY, "#000")}
        <rect
          x={LABEL_LEFT}
          y={top}
          width={METER_BOX_WIDTH}
          height={METER_BOX_HEIGHT}
          fill="#fff"
          stroke="#000"
          strokeWidth="1"
        />
        <text
          x={LABEL_LEFT + METER_BOX_WIDTH / 2}
          y={top + 17}
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="#000"
        >
          {formatMeter(callout.value)}
        </text>
      </g>
    );
  }

  return (
    <div className="h-[820px] w-[370px]">
      <svg
        viewBox="0 0 370 820"
        className="h-full w-full"
        role="img"
        aria-label={t("ui.tubingInstructionTechnicalDiagram")}
      >
        <defs>
          <SandPattern id={sandPatternId} />
          <PvcPattern id={pvcPatternId} />
          <WellHeadCapPattern id={wellHeadCapPatternId} />
          <FilterPattern id={screenPatternId} />
          <BottomCapPattern id={bottomCapPatternId} />
        </defs>

        <g transform={`translate(${startX} ${startY})`}>
          <TotalTubingLength totalIntervalLength={totalIntervalLength} />
          <TotalScreenLength totalScreenLength={totalScreenLength} />
          <AboveGroundLength aboveGroundDepth={aboveGround} />

          {/* Ground line & text */}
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

          {/* Gravel pack / borehole */}
          <rect
            x={boreholeX}
            y={boreholeY}
            width={boreholeWidth}
            height={boreholeHeight}
            fill={`url(#${sandPatternId})`}
            stroke="black"
            strokeWidth="1.5"
          />

          {/* The casing string, drawn by the shared renderer. */}
          <CasingString
            segments={segments}
            callouts={callouts}
            tubingX={tubingX}
            tubingWidth={tubingWidth}
            referenceDiameter={referenceDiameter}
            patternIds={{
              pvc: pvcPatternId,
              screen: screenPatternId,
              wellHeadCap: wellHeadCapPatternId,
              bottomCap: bottomCapPatternId,
            }}
            renderCallout={renderMeterBox}
            fixedCentralizerDisplaySize
          />

          {/* Reducer labels use the same vertically spaced label lane as
              Screen Top/Bottom; physical positions and depths stay intact. */}
          {reducerSegments.map((segment) => {
            const top = labelTops.get(`reducer-${segment.row.id}`) ?? segment.y - 8.5;
            const targetY = top + 8.5;
            return (
              <g key={`reducer-depth-${segment.row.id}`}>
                {labelLeader(segment.y, targetY, "#b45309")}
                <text
                  x={LABEL_LEFT + 4}
                  y={top + 12}
                  fontSize="11"
                  fontWeight="700"
                  fill="#92400e"
                >
                  {`Reducer ${formatMeter(segment.topMeter)}`}
                </text>
              </g>
            );
          })}

          {/* The tubing shoe is marked at its actual depth, not at a
              fixed offset above the requested drilling depth. */}
          {geometry.separateBottomMarker && (
            <g>
              <line
                x1={boreholeX - 45}
                y1={geometry.stringBottomY}
                x2={boreholeX + 20}
                y2={geometry.stringBottomY}
                stroke="#000"
                strokeWidth="2"
                strokeDasharray="6 3"
              />
              <text
                x={boreholeX - 35}
                y={geometry.stringBottomY - 5}
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fill="#000"
              >
                {geometry.savedBottom}
              </text>
            </g>
          )}

          {/* The requested hole bottom; a single line and label when the
              tubing shoe reaches it (e.g. 170 m = 170 m). */}
          <line
            x1={boreholeX - 45}
            y1={boreholeBottomY}
            x2={boreholeX + 20}
            y2={boreholeBottomY}
            stroke="#000"
            strokeWidth="2"
          />
          {(geometry.holeDepth !== null || geometry.savedBottom !== null) && (
            <text
              x={boreholeX - 35}
              y={boreholeBottomY + 20}
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              fill="#000"
            >
              {geometry.holeDepth ?? geometry.savedBottom}
            </text>
          )}

          {/* Legend */}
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
        </g>
      </svg>
    </div>
  );
}
