import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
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

import type {
  CompletionInstructionDiagramState,
  FillingMaterial,
} from "../../types/completionInstruction.types";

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
import { MATERIAL_COLOUR } from "./completionMaterial.utils";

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
  const { t, locale } = useTranslation();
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

  /*
   * The borehole wall is drawn this much past the foot of the depth
   * scale, so the hole's bottom line sits clear of the deepest zone's
   * boundary badge.
   *
   * The filling zones are scaled to the foot, so without allowing for
   * this the deepest zone stopped ten pixels short of the wall and
   * left a bare strip of borehole pattern beneath it - about 2.6 m at
   * a 167 m scale, which read as the gravel failing to reach the
   * bottom of the hole however deep it was entered.
   */
  const BOREHOLE_FOOT_OVERHANG = 10;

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

  function formatMeter(value: number) {
    return `${value.toFixed(2)} m`;
  }

  /*
   * The screen Start and End callouts.
   *
   * These used to sit at x 171..275, 104 wide and 40 tall, with the
   * value at 14px. The diagram's Depth column is around x 165 and its
   * Thickness column around x 234, so the box covered both — the
   * thickness "14.53" disappeared under "Start: 134.12 m" because the
   * box is filled solid white.
   *
   * Moved out past the Thickness column and made smaller, so it sits in
   * the empty margin instead of on top of two columns of numbers.
   */
  const METER_BOX_OFFSET = 87; // Preserve the right-side WellCAD callout positions.
  // Narrower now the "Start:" / "End:" prefix is gone.
  const METER_BOX_WIDTH = 64;
  const METER_BOX_HEIGHT = 28;

  function renderMeterBox({ y, value, kind }: ScreenCallout) {
    /*
     * No "Start:" / "End:" prefix any more. Which end of the screened
     * section a callout marks is plain from where its leader line
     * touches the string, and the words cost more width than they
     * earn - this box used to be wide enough to cover the thickness
     * label beside it.
     */

    const calculatedY = kind === "end" ? y - METER_BOX_HEIGHT : y;

    return (
      <g>
        <line
          x1={tubingX + tubingWidth}
          x2={tubingX + tubingWidth + METER_BOX_OFFSET}
          y1={y}
          y2={y}
          stroke="#000"
          strokeWidth="0.8"
        />

        <rect
          x={tubingX + tubingWidth + METER_BOX_OFFSET}
          y={calculatedY}
          width={METER_BOX_WIDTH}
          height={METER_BOX_HEIGHT}
          fill="#fff"
          stroke="#000"
          strokeWidth="1"
        />

        <text
          x={tubingX + tubingWidth + METER_BOX_OFFSET + METER_BOX_WIDTH / 2}
          y={calculatedY + 18}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="#000"
        >
          {formatMeter(value)}
        </text>
      </g>
    );
  }

  function getMaterialPattern(material: FillingMaterial) {
    switch (material.materialType) {
      case "gravel":
        return `url(#${gravelPatternId})`;
      case "clay":
        return `url(#${clayPatternId})`;
      case "cement":
        return `url(#${cementPatternId})`;
      case "gelCement":
        return `url(#${gelCemenetPatternId})`;
      case "sand":
      default:
        return `url(#${sandPatternId})`;
    }
  }

  const validFillingMaterials = diagram.fillingMaterials.filter(
    (
      material,
    ): material is FillingMaterial & {
      fromDepth: number;
      toDepth: number;
    } => material.fromDepth !== null && material.toDepth !== null,
  );

  const sortedMaterials = [...validFillingMaterials].sort((a, b) => {
    const aTop = Math.min(a.fromDepth, a.toDepth);
    const bTop = Math.min(b.fromDepth, b.toDepth);
    return aTop - bTop;
  });

  /* The deepest point any zone reaches, for the rule above. */
  const deepestZoneBottomDepth = validFillingMaterials.reduce(
    (deepest, material) =>
      Math.max(deepest, material.fromDepth, material.toDepth),
    0,
  );

  // The shared scale is in page coordinates; the materials are drawn inside
  // the translated group, so remove the transform's y offset.
  function localDepthToY(depth: number) {
    return depthToY(depth) - startY;
  }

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

  /*
   * Depth badges belong to the material immediately below a boundary.
   * Keep their original depth values but spread out their displayed Y
   * positions when neighbouring boundaries would otherwise overlap.
   * Leader lines keep each displaced badge tied to the real boundary.
   */
  const DEPTH_BADGE_HEIGHT = 18;
  const DEPTH_BADGE_GAP = 3;
  const DEPTH_BADGE_MIN_Y = boreholeY + 2;
  const DEPTH_BADGE_MAX_Y = boreholeBottomY - DEPTH_BADGE_HEIGHT - 2;
  const depthBadgeY = new Map<string, number>();
  const depthBadges = sortedMaterials
    .map((material) => ({
      id: material.id,
      bottomDepth: Math.max(material.fromDepth, material.toDepth),
    }))
    // The last material reaches the borehole foot. Its bottom depth is already
    // labelled on the ground/bottom line; do not repeat it as a colour badge.
    .filter((item) => item.bottomDepth < deepestZoneBottomDepth - 0.00001)
    .sort((a, b) => a.bottomDepth - b.bottomDepth);

  const badgeTopPositions: number[] = [];
  for (const badge of depthBadges) {
    const idealTop = localDepthToY(badge.bottomDepth) - DEPTH_BADGE_HEIGHT / 2;
    const previousTop = badgeTopPositions[badgeTopPositions.length - 1];
    badgeTopPositions.push(
      Math.max(
        idealTop,
        previousTop === undefined
          ? DEPTH_BADGE_MIN_Y
          : previousTop + DEPTH_BADGE_HEIGHT + DEPTH_BADGE_GAP,
      ),
    );
  }
  // If the lowest label was pushed below the borehole, pack upwards.
  for (let i = badgeTopPositions.length - 1; i >= 0; i -= 1) {
    const nextTop = badgeTopPositions[i + 1];
    const maximumTop =
      nextTop === undefined
        ? DEPTH_BADGE_MAX_Y
        : nextTop - DEPTH_BADGE_HEIGHT - DEPTH_BADGE_GAP;
    badgeTopPositions[i] = Math.min(badgeTopPositions[i], maximumTop);
  }
  depthBadges.forEach((badge, index) => {
    depthBadgeY.set(
      badge.id,
      Math.max(DEPTH_BADGE_MIN_Y, badgeTopPositions[index]),
    );
  });

  // Material names must stay at the vertical centre of their actual bands.
  // The previous collision-avoidance pass moved short-zone names downward,
  // notably Wetronit. Each name is one line, with a smaller font in thin bands.

  // Thickness dimensions must be shown for *every* material, even a thin
  // Cement/Wetronit interval. Pack the NUMBERS (not the arrow endpoints)
  // vertically so close intervals don't print text on top of one another.
  const thicknessLabelY = new Map<string, number>();
  const THICKNESS_LABEL_SPACING = 14;
  const thicknessItems = sortedMaterials.map((material) => ({
    id: material.id,
    idealY:
      (localDepthToY(Math.min(material.fromDepth, material.toDepth)) +
        localDepthToY(Math.max(material.fromDepth, material.toDepth))) /
        2 +
      3,
  }));
  const thicknessPositions: number[] = [];
  for (const item of thicknessItems) {
    const previous = thicknessPositions[thicknessPositions.length - 1];
    thicknessPositions.push(
      Math.max(
        item.idealY,
        previous === undefined
          ? boreholeY + 10
          : previous + THICKNESS_LABEL_SPACING,
      ),
    );
  }
  for (let i = thicknessPositions.length - 1; i >= 0; i -= 1) {
    const next = thicknessPositions[i + 1];
    thicknessPositions[i] = Math.min(
      thicknessPositions[i],
      next === undefined ? boreholeBottomY + 6 : next - THICKNESS_LABEL_SPACING,
    );
  }
  thicknessItems.forEach((item, index) => {
    thicknessLabelY.set(
      item.id,
      Math.max(boreholeY + 10, thicknessPositions[index]),
    );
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
          {sortedMaterials.map((material, index) => {
            const materialBelow = sortedMaterials[index + 1];
            const boundaryColour =
              MATERIAL_COLOUR[(materialBelow ?? material).materialType];
            const topDepth = Math.min(material.fromDepth, material.toDepth);
            const bottomDepth = Math.max(material.fromDepth, material.toDepth);

            const yTop = localDepthToY(topDepth);

            /*
             * The deepest zone runs to the foot of the borehole wall,
             * not just to the foot of the scale. The hole is filled
             * from its bottom upwards, so the lowest zone has to meet
             * the bottom of the hole as drawn.
             *
             * Only the deepest: every other zone stacks on the one
             * below it and must keep its own boundary.
             */
            const isDeepestZone = bottomDepth >= deepestZoneBottomDepth;

            const yBottom = isDeepestZone
              ? boreholeBottomY + BOREHOLE_FOOT_OVERHANG
              : localDepthToY(bottomDepth);

            const height = Math.max(yBottom - yTop, 2);

            return (
              <g key={material.id}>
                <rect
                  x={boreholeX}
                  y={yTop}
                  width={boreholeWidth}
                  height={height}
                  fill={getMaterialPattern(material)}
                  stroke="#000"
                  strokeWidth="0.8"
                />

                <line
                  x1={boreholeX - 115}
                  x2={boreholeX}
                  y1={yTop}
                  y2={yTop}
                  stroke="#000"
                  strokeWidth="0.8"
                  strokeDasharray="4 3"
                />

                <text
                  x={boreholeX - 105}
                  y={yTop + height / 2 + 3}
                  textAnchor="middle"
                  fontSize={height < 16 ? "8" : "10"}
                  fontWeight="900"
                  fontStyle="italic"
                  /*
                   * Near-black, not red. Red reads as a warning on a
                   * printed instruction, and these are simply the
                   * material names. It also prints poorly in
                   * greyscale, which is how the sheets are copied.
                   */
                  fill="#1f2937"
                >
                  {locale === "fr"
                    ? ((
                        {
                          gravel: t("sheet.gravel"),
                          clay: t("sheet.clay"),
                          cement: t("sheet.cement"),
                          gelCement: t("sheet.gelCement"),
                          sand: t("sheet.sand"),
                        } as Record<string, string>
                      )[material.materialType] ??
                      material.nameEn ??
                      t("sheet.unknownMaterial"))
                    : locale === "mn"
                      ? material.nameMn ||
                        material.nameEn ||
                        t("sheet.unknownMaterial")
                      : material.nameEn ||
                        material.nameMn ||
                        t("sheet.unknownMaterial")}
                </text>

                {/* Each internal filling boundary has a depth badge; the very
                    bottom is already labelled separately on the borehole foot. */}
                {!isDeepestZone && (
                  <g>
                    <line
                      x1={boreholeX + boreholeWidth}
                      y1={localDepthToY(bottomDepth)}
                      x2={boreholeX + boreholeWidth + 10}
                      y2={
                        (depthBadgeY.get(material.id) ?? yBottom) +
                        DEPTH_BADGE_HEIGHT / 2
                      }
                      stroke={boundaryColour.stroke}
                      strokeWidth="0.8"
                    />
                    <rect
                      x={boreholeX + boreholeWidth + 10}
                      y={depthBadgeY.get(material.id) ?? yBottom}
                      width={46}
                      height={DEPTH_BADGE_HEIGHT}
                      rx="2"
                      fill={boundaryColour.fill}
                      stroke={boundaryColour.stroke}
                      strokeWidth="0.75"
                    />

                    <text
                      x={boreholeX + boreholeWidth + 33}
                      y={(depthBadgeY.get(material.id) ?? yBottom) + 12}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={boundaryColour.text}
                    >
                      {bottomDepth.toFixed(2)}
                    </text>
                  </g>
                )}

                {/* Thickness stays left of the borehole, between material names
                    and the casing drawing. No right-side thickness guide lines. */}
                <g>
                  <line
                    x1={thicknessLineX}
                    y1={yTop}
                    x2={thicknessLineX}
                    y2={yBottom}
                    stroke="#0f172a"
                    strokeWidth="1"
                    markerStart={`url(#arrow-${safeId})`}
                    markerEnd={`url(#arrow-${safeId})`}
                  />
                  {Math.abs(
                    (thicknessLabelY.get(material.id) ??
                      yTop + height / 2 + 3) -
                      (yTop + height / 2 + 3),
                  ) > 5 && (
                    <line
                      x1={thicknessLineX + 2}
                      y1={yTop + height / 2}
                      x2={thicknessTextX - 1}
                      y2={
                        (thicknessLabelY.get(material.id) ??
                          yTop + height / 2 + 3) - 3
                      }
                      stroke="#64748b"
                      strokeWidth="0.65"
                    />
                  )}
                  <text
                    x={thicknessTextX}
                    y={
                      thicknessLabelY.get(material.id) ?? yTop + height / 2 + 3
                    }
                    fontSize="10"
                    fontWeight="700"
                    fill="#0f172a"
                  >
                    {(bottomDepth - topDepth).toFixed(2)}
                  </text>
                </g>
              </g>
            );
          })}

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
          )}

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

          {/* Legend */}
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
            fill={`url(#${gelCemenetPatternId})`}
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
        </g>
      </svg>
    </div>
  );
}
