import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useId } from "react";

type Zone = {
  key: string;
  label: string;
  marker: string;
  topM: number | null;
  bottomM: number | null;
};

type Props = {
  zones: Zone[];
  screenTopM: number | null;
  screenBottomM: number | null;
  finalDepthM: number | null;
};

/** Fill per zone, keyed to match the colours used on the paper sheet. */
const ZONE_FILL: Record<string, string> = {
  headCement: "#9ca3af",
  gelCement: "#cbd5f5",
  cementPlug: "#9ca3af",
  clay: "#c9a227",
  gravel: "#f59e0b",
};

const WIDTH = 280;
const HEIGHT = 560;
const TOP_Y = 28;
const BOTTOM_Y = HEIGHT - 40;
const HOLE_X = 92;
const HOLE_WIDTH = 96;

/**
 * Well cross-section for the final report.
 *
 * Drawn to scale against the deepest known depth rather than the sheet's
 * fixed shapes, so a zone that came in shallow or deep actually looks it.
 * The Excel version is explicitly "not at scale"; that label is kept on the
 * page because the horizontal axis still is not.
 */
export function FinalReportDiagram({
  zones,
  screenTopM,
  screenBottomM,
  finalDepthM,
}: Props) {
  const { t } = useTranslation();
  const patternId = useId().replace(/:/g, "");

  const knownDepths = [
    finalDepthM,
    screenBottomM,
    ...zones.map((zone) => zone.bottomM),
  ].filter((value): value is number => value !== null && Number.isFinite(value));

  const maxDepth = knownDepths.length > 0 ? Math.max(...knownDepths) : 0;

  // Nothing measured yet: an empty frame reads better than a division by zero.
  if (maxDepth <= 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-500">
        <LocalizedText messageKey="ui.noDepthsRecordedYetFillInThe" /></div>
    );
  }

  function depthToY(depth: number): number {
    const clamped = Math.max(0, Math.min(depth, maxDepth));

    return TOP_Y + (clamped / maxDepth) * (BOTTOM_Y - TOP_Y);
  }

  const drawableZones = zones.filter(
    (zone) =>
      zone.topM !== null &&
      zone.bottomM !== null &&
      zone.bottomM > zone.topM,
  );

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-auto w-full"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={t("ui.wellCrossSectionShowingEachFillingZone")}
    >
      <defs>
        <pattern
          id={`screen-${patternId}`}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <rect width="6" height="6" fill="#e2e8f0" />
          <path d="M0 6 L6 0" stroke="#475569" strokeWidth="1.2" />
        </pattern>
      </defs>

      {/* Ground line */}
      <line
        x1={HOLE_X - 34}
        y1={TOP_Y}
        x2={HOLE_X + HOLE_WIDTH + 34}
        y2={TOP_Y}
        stroke="#475569"
        strokeWidth="2"
      />
      <text x={HOLE_X - 38} y={TOP_Y - 8} fontSize="10" fill="#64748b">
        <LocalizedText messageKey="ui.ground" /></text>

      {/* Hole outline */}
      <rect
        x={HOLE_X}
        y={TOP_Y}
        width={HOLE_WIDTH}
        height={BOTTOM_Y - TOP_Y}
        fill="#f8fafc"
        stroke="#94a3b8"
        strokeWidth="1.5"
      />

      {/* Filling zones */}
      {drawableZones.map((zone) => {
        const y = depthToY(zone.topM as number);
        const height = depthToY(zone.bottomM as number) - y;

        return (
          <g key={zone.key}>
            <rect
              x={HOLE_X}
              y={y}
              width={HOLE_WIDTH}
              height={height}
              fill={ZONE_FILL[zone.key] ?? "#e2e8f0"}
              stroke="#475569"
              strokeWidth="0.75"
            />

            {/* Only label a band tall enough to hold the text. */}
            {height > 16 && (
              <text
                x={HOLE_X + HOLE_WIDTH / 2}
                y={y + height / 2 + 3}
                fontSize="9"
                textAnchor="middle"
                fill="#1e293b"
              >
                {zone.label}
              </text>
            )}

            <text
              x={HOLE_X - 6}
              y={y + Math.max(height / 2, 6) + 3}
              fontSize="9"
              textAnchor="end"
              fill="#64748b"
            >
              {zone.marker}
            </text>

            <text
              x={HOLE_X + HOLE_WIDTH + 6}
              y={y + 3}
              fontSize="9"
              fill="#64748b"
            >
              {(zone.topM as number).toFixed(1)}
            </text>
          </g>
        );
      })}

      {/* Screen interval, drawn over the gravel it sits inside */}
      {screenTopM !== null &&
        screenBottomM !== null &&
        screenBottomM > screenTopM && (
          <g>
            <rect
              x={HOLE_X + HOLE_WIDTH / 2 - 14}
              y={depthToY(screenTopM)}
              width={28}
              height={depthToY(screenBottomM) - depthToY(screenTopM)}
              fill={`url(#screen-${patternId})`}
              stroke="#334155"
              strokeWidth="1"
            />

            <text
              x={HOLE_X + HOLE_WIDTH + 6}
              y={depthToY(screenBottomM) + 3}
              fontSize="9"
              fill="#64748b"
            >
              {screenBottomM.toFixed(1)}
            </text>
          </g>
        )}

      {/* Final depth */}
      {finalDepthM !== null && (
        <g>
          <line
            x1={HOLE_X - 10}
            y1={depthToY(finalDepthM)}
            x2={HOLE_X + HOLE_WIDTH + 10}
            y2={depthToY(finalDepthM)}
            stroke="#0f172a"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />

          <text
            x={HOLE_X + HOLE_WIDTH + 6}
            y={depthToY(finalDepthM) + 14}
            fontSize="9"
            fill="#0f172a"
          >
            {finalDepthM.toFixed(1)} m
          </text>
        </g>
      )}
    </svg>
  );
}
