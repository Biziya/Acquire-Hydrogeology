import type { CasingEquipment } from "#shared/types/common.types.ts";
import type { resolveTubeShape } from "#features/well-diagram/utils/casingEquipment.ts";

import type { TubingInterval } from "../types.ts";

import { topReducerIndexOf } from "./tubingDiameters.ts";
import { lengthAfterTubeTypeChange } from "./tubingLengthInput.ts";
import { centralizerAfterTypeChange } from "./tubingCentralizer.ts";
import { parseOptionalNumber, parseRequiredNumber } from "./tubingIntervalInput.ts";

export type TubingIntervalField =
  "length" | "diameter" | "tubeTypeId" | "hasCentralizer" | "centralizerPosition";

type TubeShape = ReturnType<typeof resolveTubeShape>;

export interface TubingIntervalLookups {
  getTubeShape: (tubeTypeId: string | null | undefined) => TubeShape;
  getLengthOptions: (tubeTypeId: string | null | undefined) => number[];
  getDefaultLength: (tubeTypeId: string | null | undefined) => number;
}

// Sequence 1 is at the bottom. The topmost reducer separates
// UpperCasing above from LowerCasing below. Only casing equipment changes;
// the crossover, screens, caps and centralisers retain their own types.
export function applyCasingTypePolicy(
  nextRows: TubingInterval[],
  casingEquipments: CasingEquipment[],
  hasReducer: boolean | undefined,
): TubingInterval[] {
  const ordered = [...nextRows].sort((a, b) => a.sequence - b.sequence);
  const reducerIndex = hasReducer === false
    ? -1
    : topReducerIndexOf(ordered, casingEquipments);

  const upperEquipment = casingEquipments.filter(
    (equipment) => equipment.caseType === "UpperCasing",
  );
  const lowerEquipment = casingEquipments.filter(
    (equipment) => equipment.caseType === "LowerCasing",
  );

  const replacements = new Map<string, string>();
  ordered.forEach((row, index) => {
    const selected = casingEquipments.find((item) => item.id === row.tubeTypeId);
    if (selected?.caseType !== "UpperCasing" && selected?.caseType !== "LowerCasing") {
      return;
    }

    const requiredType = reducerIndex !== -1 && index < reducerIndex
      ? "LowerCasing"
      : "UpperCasing";
    if (selected.caseType === requiredType) return;

    const candidates = requiredType === "LowerCasing" ? lowerEquipment : upperEquipment;
    // Do not guess an equipment ID if the reference table is ambiguous/missing.
    if (candidates.length === 1) replacements.set(row.id, candidates[0].id);
  });

  return nextRows.map((row) => {
    const tubeTypeId = replacements.get(row.id);
    return tubeTypeId ? { ...row, tubeTypeId } : row;
  });
}

export function recalculateTotalLengths(
  rowsToRecalculate: TubingInterval[],
): TubingInterval[] {
  const sortedRows = [...rowsToRecalculate].sort(
    (first, second) => first.sequence - second.sequence,
  );

  let cumulativeLength = 0;

  const recalculatedRows = sortedRows.map((row) => {
    cumulativeLength += row.length;

    return {
      ...row,
      totalLength: Number(cumulativeLength.toFixed(2)),
    };
  });

  return recalculatedRows.sort(
    (first, second) => second.sequence - first.sequence,
  );
}

export function normalizeSequences(
  rowsToNormalize: TubingInterval[],
): TubingInterval[] {
  const sortedRows = [...rowsToNormalize].sort(
    (first, second) => first.sequence - second.sequence,
  );

  return sortedRows.map((row, index) => ({
    ...row,
    sequence: index + 1,
  }));
}

export function prepareRows(rowsToPrepare: TubingInterval[]): TubingInterval[] {
  const normalizedRows = normalizeSequences(rowsToPrepare);

  // Only the user controls the centraliser checkboxes. Never infer them
  // from neighbouring screen joints while adding, deleting or batching.
  return recalculateTotalLengths(normalizedRows);
}

/** One edited field applied to the row it belongs to. */
export function applyIntervalFieldChange(
  row: TubingInterval,
  field: TubingIntervalField,
  value: string,
  { getTubeShape, getLengthOptions, getDefaultLength }: TubingIntervalLookups,
): TubingInterval {
  if (field === "length") {
    return {
      ...row,
      length: parseRequiredNumber(value, row.length),
    };
  }

  if (field === "diameter") {
    return {
      ...row,
      diameter: parseOptionalNumber(value),
    };
  }

  if (field === "tubeTypeId") {
    const nextTubeTypeId = value || null;

    /*
     * A reducer keeps whatever length it has: there is no sensible
     * default for a machined fitting, and the list-based one put
     * 5.73 m - the longest PVC joint - against something usually
     * under a metre.
     */
    const nextLength = lengthAfterTubeTypeChange(
      row.length,
      getTubeShape(nextTubeTypeId),
      getLengthOptions(nextTubeTypeId),
      getDefaultLength(nextTubeTypeId),
    );

    /*
     * The diameter is NOT set here any more.
     *
     * It used to be a literal 150 for a crossover and 100 for
     * anything else, which threw away whatever had been typed and
     * - because the diagram draws each joint as diameter/widest -
     * redrew every other joint at two thirds width the moment one
     * 150 appeared in a string of 100s.
     *
     * Changing a tube type can move the reducer, so the whole
     * string is re-assigned below instead, from the hole's own
     * upper and lower sizes.
     */
    return {
      ...row,
      tubeTypeId: nextTubeTypeId,
      length: nextLength,
      hasCentralizer: centralizerAfterTypeChange(
        row.hasCentralizer,
        getTubeShape(nextTubeTypeId),
      ),
      centralizerPosition: centralizerAfterTypeChange(
        row.hasCentralizer,
        getTubeShape(nextTubeTypeId),
      ) ? (row.centralizerPosition ?? null) : null,
    };
  }

  if (field === "hasCentralizer") {
    const enabled = value === "true";
    return {
      ...row,
      hasCentralizer: enabled,
      // Newly enabled centralizers start at the middle of this tube.
      // An explicitly selected upper/lower position is preserved.
      // Clearing the checkbox clears the associated position.
      centralizerPosition: enabled ? (row.centralizerPosition ?? "middle") : null,
    };
  }

  if (field === "centralizerPosition") {
    if (!row.hasCentralizer) return row;
    return {
      ...row,
      centralizerPosition:
        value === "upper" ? "upper" :
        value === "middle" ? "middle" :
        value === "lower" ? "lower" : null,
    };
  }

  return row;
}
