import { useTranslation } from "#shared/i18n/useTranslation.ts";
import {
  maxTubingDepth,
  showsTopReducerDepth,
  tubingSectionTotals,
} from "../../utils/tubingSections.ts";

import type { CasingEquipment } from "#shared/types/common.types.ts";
import type { TubingInterval } from "../../types/tubingInstruction.types";

/*
 * How much pipe of each kind the string takes, and how deep it goes.
 *
 * Read off the intervals rather than stored, so it cannot fall out of
 * step with the table above it. All the arithmetic is in
 * tubingSections.ts, where it is unit tested; this file only lays it
 * out.
 */

type Props = {
  intervals: TubingInterval[];
  casingEquipments: CasingEquipment[];
  tubingBottomDepth: number | null | undefined;

  /**
   * The hole's sub-purpose, free text on the hole record.
   *
   * Decides whether the top reducer's depth is shown: a producer
   * steps and an injector does not. See showsTopReducerDepth.
   */
  subPurpose: string | null | undefined;
};

function metres(value: number | null): string {
  // "not recorded", never a silent 0 - a string nobody measured and a
  // string of no length are different things.
  return value === null ? "—" : `${value.toFixed(2)} m`;
}

function Line({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 border-b border-slate-100 py-1 last:border-b-0 ${
        strong ? "font-semibold text-slate-900" : "text-slate-700"
      }`}
    >
      <span className="text-[12px]">{label}</span>
      <span className="text-[13px] tabular-nums">{value}</span>
    </div>
  );
}

export function TubingSectionTotals({
  intervals,
  casingEquipments,
  tubingBottomDepth,
  subPurpose,
}: Props) {
  const { t } = useTranslation();
  const totals = tubingSectionTotals(intervals, casingEquipments);
  const deepest = maxTubingDepth(intervals, tubingBottomDepth);

  // `totals.topReducerDepthM` starts at the TOP of the tubing string.
  // The drawing instead measures from ground level, anchoring the string
  // at the actual tubing-bottom depth. Use that same coordinate system.
  // Do not assume the string starts at ground level when no bottom depth
  // was recorded.
  const topReducerDepthFromGroundM =
    totals.topReducerDepthM !== null &&
    tubingBottomDepth != null &&
    Number.isFinite(tubingBottomDepth) &&
    tubingBottomDepth > 0
      ? Number(
          (tubingBottomDepth -
            (totals.totalStringM - totals.topReducerDepthM)).toFixed(2),
        )
      : null;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-2 text-[13px] font-semibold text-slate-900">
        {t("tubing.sectionLengths")}
      </h2>

      <Line label={t("tubing.screens")} value={metres(totals.screensM)} />
      <Line
        label={t("tubing.bottomTubing")}
        value={metres(totals.bottomTubingM)}
      />
      <Line
        label={t("tubing.upperBelowReducer")}
        value={metres(totals.upperBelowReducerM)}
      />
      <Line
        label={t("tubing.upperAboveReducer")}
        value={metres(totals.upperAboveReducerM)}
      />

      {/*
        On its own line rather than folded into either upper section,
        which it sits between. This is what makes the lines above plus
        this one come to the total below, with nothing unexplained.
      */}
      <Line label={t("tubing.reducer")} value={metres(totals.reducerM)} />

      <div className="mt-2 border-t border-slate-200 pt-2">
        <Line
          label={t("tubing.totalString")}
          value={metres(totals.totalStringM)}
          strong
        />

        {/*
          Production wells only: an injector is one diameter all the
          way down, so it has no division to report.
        */}
        {totals.topReducerDepthM !== null &&
          showsTopReducerDepth(subPurpose, totals.reducerM > 0) && (
          <Line
            label={t("tubing.topReducerDepth")}
            value={metres(topReducerDepthFromGroundM)}
          />
          )}

        <Line
          label={t("tubing.maxTubingDepth")}
          value={metres(deepest)}
          strong
        />
      </div>
    </section>
  );
}
