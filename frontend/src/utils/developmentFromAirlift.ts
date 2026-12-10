// src/utils/developmentFromAirlift.ts
//
// Filling the Input Report's development table from the Airlift sheet.
//
// The two are the same work written down twice. AirliftStep's own type
// comment says it plainly: "One row of the development table." The
// airlift sheet is filled in at the rig as the well is developed, and
// the input report then asked for the same hours, pressures and flow
// rates to be typed again - which is slow and is how the two sheets
// end up disagreeing.
//
// What carries over, and what does not:
//
//   fromTime      -> startTime
//   next fromTime -> endTime        (the airlift sheet stores only the
//                                    start of each row; the end is the
//                                    next row's start, Excel D36 = C38)
//   label / kind  -> developmentType
//   pressureBar   -> pressureBar
//   flowRateM3h   -> flowRateM3h
//   waterQuality  -> waterQuality
//   header date   -> date           (one date for the whole sheet)
//
// Column depth and decenter are not recorded on the airlift sheet, so
// those are left null for someone to fill in. It does carry a sample number
// and an observation, which the development table has nowhere to put;
// those stay on the airlift sheet rather than being crammed into
// waterQuality.
//
// Kept free of React so it can be unit tested directly.

import type { AirliftStep } from "../types/airlift.types";
import type { InputReportDevelopment } from "../types/inputReport.types";

export type DevelopmentDraft = Omit<InputReportDevelopment, "id" | "inputReportId">;

function clean(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * How one airlift row should be named in the development table.
 *
 * The row's own label where it has one, and the step kind otherwise -
 * a row that says only "start" is still more use than a blank.
 */
export function developmentTypeOf(step: AirliftStep): string {
  const label = clean(step.label);

  return label !== "" ? label : clean(step.kind);
}

/**
 * Whether an airlift row is worth carrying over.
 *
 * A row with no time and nothing measured is an empty line on the
 * paper sheet, not a development run. Copying those would fill the
 * development table with blanks that then have to be deleted.
 */
export function isWorthCopying(step: AirliftStep): boolean {
  return (
    clean(step.fromTime) !== "" ||
    step.pressureBar !== null ||
    step.flowRateM3h !== null ||
    clean(step.waterQuality) !== "" ||
    step.ph != null ||
    step.ecMsCm != null ||
    step.temperatureC != null
  );
}

/**
 * The development rows an airlift sheet implies.
 *
 * Rows are taken in sequence order, and each row's end time is the
 * next one's start. The last row has no next, so its end is left
 * null - the airlift sheet genuinely does not record when the final
 * step stopped, and inventing one would be worse than leaving it for
 * someone to enter.
 */
export function developmentFromAirlift(
  steps: readonly AirliftStep[],
  headerDate: string | null | undefined,
): DevelopmentDraft[] {
  const ordered = [...steps]
    .sort((first, second) => first.sequence - second.sequence)
    .filter(isWorthCopying);

  const date = clean(headerDate) === "" ? null : clean(headerDate);

  return ordered.map((step, index) => ({
    sequence: index + 1,

    date,
    startTime: clean(step.fromTime) === "" ? null : clean(step.fromTime),
    // The next row's start is this row's end; the last row has none.
    endTime: clean(ordered[index + 1]?.fromTime) || null,

    developmentType: developmentTypeOf(step),

    pressureBar: step.pressureBar,
    // No column depth on the airlift sheet.
    columnDepthM: null,
    flowRateM3h: step.flowRateM3h,

    waterQuality: clean(step.waterQuality),

    ecMsCm: step.ecMsCm ?? null,
    ph: step.ph ?? null,
    temperatureC: step.temperatureC ?? null,
    // Not recorded on the airlift sheet.
    decenterM: null,
  }));
}
