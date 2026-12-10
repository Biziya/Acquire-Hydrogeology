import type { ScreenCallout } from "#features/well-diagram/utils/casingString.ts";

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

/** One screen Start/End depth box with its leader line from the string. */
export function DiagramScreenCallout({
  callout: { y, value, kind },
  tubingX,
  tubingWidth,
}: {
  callout: ScreenCallout;
  tubingX: number;
  tubingWidth: number;
}) {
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
