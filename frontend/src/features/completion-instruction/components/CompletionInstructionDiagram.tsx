import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useId } from "react";
import type { CasingEquipment } from "#shared/types/common.types.ts";
import {
  buildCasingSegments,
  referenceDiameterOf,
  screenCallouts,
  type ScreenCallout,
} from "#features/well-diagram/utils/casingString.ts";
import { CasingString } from "#features/well-diagram/components/CasingString.tsx";
import type { TubingInterval } from "#features/tubing-instruction/types.ts";

import type { CompletionInstructionDiagramState } from "../types";

import {
  SandPattern,
  GravelPattern,
  ClayPattern,
  CementPattern,
  GelCementPattern,
  PvcPattern,
  BottomCapPattern,
  FilterPattern,
  WellHeadCapPattern,
} from "#features/well-diagram/components/DiagramPatterns.tsx";
import {
  BOREHOLE_FOOT_OVERHANG,
  completionFillZones,
  depthBadgeLayout,
  thicknessLabelLayout,
} from "../utils/completionDiagramLayout.ts";
import { DiagramFillZones } from "./DiagramFillZones.tsx";
import {
  DiagramConcreteApron,
  DiagramDepthFoot,
  DiagramDepthHeader,
} from "./DiagramDepthLabels.tsx";
import { DiagramLegend } from "./DiagramLegend.tsx";
import { DiagramScreenCallout } from "./DiagramScreenCallout.tsx";

type Props = {
  diagram: CompletionInstructionDiagramState;
  hasConcreteApron?: boolean;
  tubingIntervals: TubingInterval[];
  casingEquipments: CasingEquipment[];
  /** Optional realised screen from WellCAD; Final Report only. */
  realisedScreen?: { topM: number | null; bottomM: number | null };
  depthToY: (depth: number) => number;
};

export function CompletionInstructionDiagram({
  diagram,
  hasConcreteApron = false,
  tubingIntervals,
  casingEquipments,
  realisedScreen,
  depthToY,
}: Props) {
  const { t } = useTranslation();
  const reactId = useId();
  const safeId = reactId.replace(/:/g, "");

  const startX = 20;
  const startY = 60;

  const sandPatternId = `sand-pattern-${safeId}`;
  const gravelPatternId = `gravel-pattern-${safeId}`;
  const clayPatternId = `clay-pattern-${safeId}`;
  const cementPatternId = `cement-pattern-${safeId}`;
  const gelCemenetPatternId = `gel-cement-pattern-${safeId}`;

  const pvcPatternId = `pvc-pattern-${safeId}`;
  const wellHeadCapPatternId = `well-head-pattern-${safeId}`;
  const screenPatternId = `screen-pattern-${safeId}`;
  const bottomCapPatternId = `bottom-cap-pattern-${safeId}`;

  // Give the left side room for material names and vertical thickness dimensions.
  const boreholeX = 130;
  const thicknessLineX = boreholeX - 54;
  const thicknessTextX = thicknessLineX + 6;
  const boreholeY = 20;
  const boreholeWidth = 62;
  const boreholeHeight = 630;
  const boreholeBottomY = boreholeY + boreholeHeight;

  const tubingX = boreholeX + 19;
  const tubingWidth = 24;

  const totalIntervalLength = tubingIntervals.reduce(
    (sum, row) => sum + row.length,
    0,
  );

  const tubingBottomDepth =
    diagram.tubingBottomDepth > 0
      ? diagram.tubingBottomDepth
      : totalIntervalLength;

  // Stacking, widths and the screen callouts all come from the shared
  // module, so this sheet and the Tubing sheet draw one string.
  //
  // This sheet passes its own scale. The foot of this drawing is the
  // bottom of the HOLE, and the casing hangs above it: a string run to
  // 166.5 m in a 167 m hole leaves half a metre of sump that the
  // gravel fills. Without the scale the shoe was pinned to the foot,
  // so the casing was drawn half a metre too long and covered the
  // gravel below it - the shoe and the hole bottom landed on the same
  // pixel. The Tubing sheet passes none and keeps its own behaviour,
  // which is right there: the string is the whole drawing.
  const segments = buildCasingSegments({
    intervals: tubingIntervals,
    casingEquipments,
    tubingBottomDepth,
    boreholeBottomY,
    boreholeHeight,
  });

  const referenceDiameter = referenceDiameterOf(tubingIntervals);
  const hasRealisedScreen =
    realisedScreen?.topM != null &&
    realisedScreen?.bottomM != null &&
    realisedScreen.topM >= 0 &&
    realisedScreen.bottomM > realisedScreen.topM;

  // In Final Report only: draw the logged screen at its measured depth,
  // rather than leaving the instructed screen in a conflicting location.
  // Keep every casing segment's size, diameter and type otherwise unchanged.
  const visibleSegments = hasRealisedScreen
    ? segments.map((segment) =>
        segment.shape === "screen"
          ? { ...segment, shape: "casing" as const }
          : segment,
      )
    : segments;
  const callouts: ScreenCallout[] = hasRealisedScreen
    ? [
        {
          kind: "end",
          y: depthToY(realisedScreen.topM!) - startY,
          value: realisedScreen.topM!,
        },
        {
          kind: "start",
          y: depthToY(realisedScreen.bottomM!) - startY,
          value: realisedScreen.bottomM!,
        },
      ]
    : screenCallouts(segments);

  function renderMeterBox(callout: ScreenCallout) {
    return (
      <DiagramScreenCallout
        callout={callout}
        tubingX={tubingX}
        tubingWidth={tubingWidth}
      />
    );
  }

  const { sortedMaterials, deepestZoneBottomDepth } = completionFillZones(
    diagram.fillingMaterials,
  );

  // The shared scale is in page coordinates; the materials are drawn inside
  // the translated group, so remove the transform's y offset.
  function localDepthToY(depth: number) {
    return depthToY(depth) - startY;
  }

  const depthBadgeY = depthBadgeLayout({
    sortedMaterials,
    deepestZoneBottomDepth,
    localDepthToY,
    boreholeY,
    boreholeBottomY,
  });

  const thicknessLabelY = thicknessLabelLayout({
    sortedMaterials,
    localDepthToY,
    boreholeY,
    boreholeBottomY,
  });

  return (
    <div className="h-[900px] w-[390px]">
      <svg
        viewBox="0 0 390 900"
        className="h-full w-full"
        role="img"
        aria-label={t("ui.completionInstructionTechnicalDiagram")}
      >
        <defs>
          <SandPattern id={sandPatternId} />
          <GravelPattern id={gravelPatternId} />
          <ClayPattern id={clayPatternId} />
          <CementPattern id={cementPatternId} />
          <GelCementPattern id={gelCemenetPatternId} />

          <PvcPattern id={pvcPatternId} />
          <WellHeadCapPattern id={wellHeadCapPatternId} />
          <FilterPattern id={screenPatternId} />
          <BottomCapPattern id={bottomCapPatternId} />
          <marker
            id={`arrow-${safeId}`}
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#0f172a" />
          </marker>
        </defs>

        <g transform={`translate(${startX} ${startY})`}>
          <DiagramDepthHeader
            boreholeX={boreholeX}
            boreholeWidth={boreholeWidth}
            boreholeY={boreholeY}
            thicknessLineX={thicknessLineX}
          />

          {/* Gravel pack / borehole */}
          <rect
            x={boreholeX}
            y={boreholeY}
            width={boreholeWidth}
            height={boreholeHeight + BOREHOLE_FOOT_OVERHANG}
            fill={`url(#${sandPatternId})`}
            stroke="black"
            strokeWidth="1.5"
          />

          {/* Dynamic filling materials */}
          <DiagramFillZones
            sortedMaterials={sortedMaterials}
            deepestZoneBottomDepth={deepestZoneBottomDepth}
            localDepthToY={localDepthToY}
            depthBadgeY={depthBadgeY}
            thicknessLabelY={thicknessLabelY}
            boreholeX={boreholeX}
            boreholeWidth={boreholeWidth}
            boreholeBottomY={boreholeBottomY}
            thicknessLineX={thicknessLineX}
            thicknessTextX={thicknessTextX}
            arrowMarkerId={`arrow-${safeId}`}
            patternIds={{
              sand: sandPatternId,
              gravel: gravelPatternId,
              clay: clayPatternId,
              cement: cementPatternId,
              gelCement: gelCemenetPatternId,
            }}
          />

          {/* The casing string, drawn by the shared renderer. */}
          <CasingString
            segments={visibleSegments}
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
          />

          {/* Logged screen band: replaces the planned hatch in Final Report only. */}
          {hasRealisedScreen && (
            <rect
              x={tubingX}
              y={depthToY(realisedScreen.topM!) - startY}
              width={tubingWidth}
              height={Math.max(
                1,
                depthToY(realisedScreen.bottomM!) -
                  depthToY(realisedScreen.topM!),
              )}
              fill={`url(#${screenPatternId})`}
              stroke="#334155"
              strokeWidth="1"
            />
          )}

          {/* 0.30 m concrete apron, drawn schematically above ground.
              Never move the depth origin or change any material quantity. */}
          {hasConcreteApron && (
            <DiagramConcreteApron
              boreholeX={boreholeX}
              boreholeWidth={boreholeWidth}
              boreholeY={boreholeY}
            />
          )}

          <DiagramDepthFoot
            diagram={diagram}
            boreholeX={boreholeX}
            boreholeBottomY={boreholeBottomY}
          />

          {/* Legend */}
          <DiagramLegend
            boreholeX={boreholeX}
            boreholeBottomY={boreholeBottomY}
            gravelPatternId={gravelPatternId}
            clayPatternId={clayPatternId}
            cementPatternId={cementPatternId}
            gelCementPatternId={gelCemenetPatternId}
          />
        </g>
      </svg>
    </div>
  );
}
