import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { tubingFeedbackLabels } from "#shared/i18n/tubingFeedbackLabels.ts";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useEffect, useState } from "react";

import type { CasingEquipment } from "#shared/types/common.types.ts";

import type { TubingInterval } from "../../types/tubingInstruction.types";

import {
  PVC_CASING_LENGTH_OPTIONS,
  SCREEN_LENGTH_OPTIONS,
  BOTTOM_CAP_LENGTH_OPTIONS,
} from "#shared/types/common.types.ts";
import { createId } from "#shared/utils/createId.ts";
import {
  getEquipmentLabel,
  isScreenShape,
  resolveTubeShape,
} from "#features/well-diagram/utils/casingEquipment.ts";
import {
  assignDiameters,
  diameterChoices,
  topReducerIndexOf,
} from "../../utils/tubingDiameters.ts";
import {
  lengthAfterTubeTypeChange,
  usesFreeLength,
} from "../../utils/tubingLengthInput.ts";
import {
  canPlaceCentralizer,
  centralizerAfterTypeChange,
} from "../../utils/tubingCentralizer.ts";
import {
  casingLengthOptions,
  capLengthOptions,
  type CasingLengthRow,
} from "../../utils/casingLengthOptions.ts";

interface Props {
  rows: TubingInterval[];
  casingEquipments: CasingEquipment[];
  drillHoleId: string;
  allocatedCentralizers?: number | null;

  /**
   * The hole's two nominal casing sizes, from General Info.
   *
   * Used to fill a joint's diameter in from which side of the reducer
   * it sits on, rather than asking for a number that is already
   * recorded. Either may be absent, in which case that side keeps
   * whatever diameter it has.
   */
  upperCasingDn?: number | null;
  lowerCasingDn?: number | null;
  /** The explicit reducer setting in General Info; No means one DN for all joints. */
  hasReducer?: boolean;

  /**
   * Joint lengths as each supplier makes them, from
   * HG_REF_CasingLength.
   *
   * The lengths were three hardcoded arrays, mixing KNK's 5.73 m
   * casing with Stuewa's 5.66 m screen - and Stuewa's own 5.70 m
   * casing was not offered at all.
   */
  casingLengths?: CasingLengthRow[];

  /** Supplier names for this hole, used to narrow those lengths. */
  casingSupplierName?: string | null;
  screenSupplierName?: string | null;
  bottomCapSupplierName?: string | null;
  headCapSupplierName?: string | null;

  /** Nominal sizes offered in the diameter dropdown. */
  tubingSizes?: { nominalDn?: number | null }[];

  onChange: (rows: TubingInterval[]) => void;
}

function parseOptionalNumber(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * A tubing length, which must be a real length of pipe.
 *
 * This accepted any finite number, so 0 and negative values passed
 * straight through: a zero-length interval contributes nothing to the
 * string but still occupies a row and is counted in the totals, and a
 * negative one shortens the string it is supposed to extend. The
 * previous value is kept instead, so the field can never hold a length
 * that is not a length.
 */
function parseRequiredNumber(value: string, fallback: number): number {
  if (value.trim() === "") {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

function formatValue(value: number | null | undefined) {
  return value === undefined || value === null ? "?" : value.toString();
}

/** Keep interval cards visually aligned with the tubing diagram equipment types. */
function intervalCardColors(shape: ReturnType<typeof resolveTubeShape>) {
  switch (shape) {
    case "screen":
      return {
        card: "border-sky-300 bg-sky-50",
        header: "border-sky-200 bg-sky-100",
      };
    case "wideCasing":
      return {
        card: "border-amber-300 bg-amber-50",
        header: "border-amber-200 bg-amber-100",
      };
    case "headCap":
      return {
        card: "border-violet-300 bg-violet-50",
        header: "border-violet-200 bg-violet-100",
      };
    case "bottomCap":
      return {
        card: "border-rose-300 bg-rose-50",
        header: "border-rose-200 bg-rose-100",
      };
    case "casing":
      return {
        card: "border-slate-300 bg-slate-50",
        header: "border-slate-200 bg-slate-100",
      };
    default:
      return {
        card: "border-slate-200 bg-slate-50",
        header: "border-slate-200 bg-white",
      };
  }
}

export function TubingIntervalEditor({
  rows,
  casingEquipments,
  drillHoleId,
  upperCasingDn,
  lowerCasingDn,
  hasReducer,
  tubingSizes = [],
  casingLengths = [],
  casingSupplierName = null,
  screenSupplierName = null,
  bottomCapSupplierName = null,
  headCapSupplierName = null,
  allocatedCentralizers,
  onChange,
}: Props) {
  const { t, locale } = useTranslation();
  const feedback = tubingFeedbackLabels[locale];
  // No reducer in General Info means that lower and upper nominal DNs are identical.
  // If the reducer is Yes, the existing physical reducer position divides the two sizes.
  const enforcedDiameters = {
    upper: upperCasingDn,
    lower: hasReducer === false ? upperCasingDn : lowerCasingDn,
  };
  // Sequence 1 is at the bottom. The topmost reducer separates
  // UpperCasing above from LowerCasing below. Only casing equipment changes;
  // the crossover, screens, caps and centralisers retain their own types.
  const applyCasingTypePolicy = (nextRows: TubingInterval[]): TubingInterval[] => {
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
  };

  const applyDiameterPolicy = (nextRows: TubingInterval[]) => {
    const corrected = applyCasingTypePolicy(nextRows);
    return assignDiameters(corrected, casingEquipments, enforcedDiameters);
  };

  // Correct both equipment type and diameter for existing rows too.
  // Check both fields to avoid a state-update loop.
  useEffect(() => {
    const nextRows = applyDiameterPolicy(rows);
    if (nextRows.some((next, index) =>
      next.diameter !== rows[index].diameter ||
      next.tubeTypeId !== rows[index].tubeTypeId
    )) {
      onChange(nextRows);
    }
  }, [rows, casingEquipments, upperCasingDn, lowerCasingDn, hasReducer, onChange]);
  type BatchQuantities = Record<string, number>;

  /*
   * Bulk Apply uses the same supplier-specific casing lengths
   * as the individual interval editor.
   * Fixed lengths are only a fallback when reference data is empty.
   */
  const referenceBatchLengths = casingLengthOptions(
    casingLengths,
    "casing",
    casingSupplierName,
  );

  const batchCasingLengths =
    referenceBatchLengths.length > 0
      ? referenceBatchLengths
      : PVC_CASING_LENGTH_OPTIONS;

  /*
   * Inputs are "how many to add", so they always start at zero and return
   * to zero after applying. They previously mirrored how many rows already
   * existed, which made the boxes look pre-filled and meant Apply rebuilt
   * the casing set instead of extending it.
   */
  const emptyBatchQuantities = () =>
    batchCasingLengths.reduce<BatchQuantities>((result, length) => {
      result[length.toString()] = 0;

      return result;
    }, {});

  const [batchQuantities, setBatchQuantities] =
    useState<BatchQuantities>(emptyBatchQuantities);

  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const batchTotal = batchCasingLengths.reduce(
    (total, length) => total + (batchQuantities[length.toString()] ?? 0),
    0,
  );

  const usedCentralizers = rows.filter((row) => row.hasCentralizer).length;

  const centralizerLimitReached =
    allocatedCentralizers !== null &&
    allocatedCentralizers !== undefined &&
    usedCentralizers >= allocatedCentralizers;

  function getTubeShape(tubeTypeId: string | null | undefined) {
    return resolveTubeShape(casingEquipments, tubeTypeId);
  }

  function isScreen(tubeTypeId: string | null | undefined) {
    return isScreenShape(getTubeShape(tubeTypeId));
  }

  function getLengthOptions(tubeTypeId: string | null | undefined) {
    /*
     * From HG_REF_CasingLength, narrowed to the supplier this hole is
     * cased or screened by. The hardcoded arrays are kept only as a
     * fallback for a table that has not been filled in - an empty
     * dropdown would stop work altogether.
     */
    if (isScreen(tubeTypeId)) {
      const fromTable = casingLengthOptions(
        casingLengths,
        "screen",
        screenSupplierName,
      );

      return fromTable.length > 0 ? fromTable : SCREEN_LENGTH_OPTIONS;
    }

    // Caps are short end fittings rather than lengths of pipe, so they take
    // the cap length rather than a casing length.
    const shape = getTubeShape(tubeTypeId);

    if (shape === "bottomCap" || shape === "headCap") {
      const capKind = shape === "bottomCap" ? "bottomCap" : "headCap";
      const capSupplier = shape === "bottomCap" ? bottomCapSupplierName : headCapSupplierName;
      const fromTable = capLengthOptions(casingLengths, capKind, capSupplier);

      return fromTable.length > 0 ? fromTable : BOTTOM_CAP_LENGTH_OPTIONS;
    }

    const fromTable = casingLengthOptions(
      casingLengths,
      "casing",
      casingSupplierName,
    );

    return fromTable.length > 0 ? fromTable : PVC_CASING_LENGTH_OPTIONS;
  }

  function getDefaultLength(tubeTypeId: string | null | undefined) {
    const options = getLengthOptions(tubeTypeId);

    // The longest option is the one actually run in the field; the shorter
    // ones exist to make up the remainder at the bottom of the string.
    return options[options.length - 1] ?? 5.73;
  }

  function getTubeTypeLabel(tubeTypeId: string | null | undefined) {
    return getEquipmentLabel(casingEquipments, tubeTypeId);
  }

  function isCollapsed(id: string) {
    return !expandedIds.includes(id);
  }

  function toggleCollapsed(id: string) {
    setExpandedIds((current) =>
      current.includes(id)
        ? current.filter((existing) => existing !== id)
        : [...current, id],
    );
  }

  function recalculateTotalLengths(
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

  function normalizeSequences(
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

  function prepareRows(rowsToPrepare: TubingInterval[]): TubingInterval[] {
    const normalizedRows = normalizeSequences(rowsToPrepare);

    // Only the user controls the centraliser checkboxes. Never infer them
    // from neighbouring screen joints while adding, deleting or batching.
    return recalculateTotalLengths(normalizedRows);
  }

  function updateRow(
    id: string,
    field: "length" | "diameter" | "tubeTypeId" | "hasCentralizer" | "centralizerPosition",
    value: string,
  ) {
    const updatedRows: TubingInterval[] = rows.map((row): TubingInterval => {
      if (row.id !== id) {
        return row;
      }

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
    });

    // Keep the exact manual selection on every other row. In particular,
    // editing a length must never restore a centraliser the user removed.
    const nextRows = recalculateTotalLengths(updatedRows);

    /*
     * Re-assign diameters from the hole's two casing sizes, except
     * when the diameter is what just changed - overwriting the value
     * somebody has only this moment chosen would make the dropdown
     * look broken.
     *
     * Done over the whole string rather than the edited row because
     * changing a tube type can add or remove the reducer, which moves
     * the boundary every other joint is measured against.
     */
    // Use the authoritative General Info DN even after a manual diameter edit.
    onChange(applyDiameterPolicy(nextRows));
  }

  function updateBatchQuantity(length: number, value: string) {
    const parsedValue = Number(value);

    const quantity =
      value === "" || !Number.isInteger(parsedValue) || parsedValue < 0
        ? 0
        : parsedValue;

    setBatchQuantities((current) => ({
      ...current,
      [length.toString()]: quantity,
    }));
  }

  function applyBatchRows() {
    const casingEquipment =
      casingEquipments.find(
        (equipment) =>
          resolveTubeShape(casingEquipments, equipment.id) === "casing",
      ) ?? null;

    if (!casingEquipment) {
      return;
    }

    /*
     * The quantities are how many rows to ADD, not a target total. The
     * previous version treated them as a target and rebuilt the casing set
     * from scratch, which silently deleted rows whenever the entered number
     * was lower than the number already present.
     */
    const newCasingRows: TubingInterval[] = [];

    batchCasingLengths.forEach((length) => {
      const quantityToAdd = batchQuantities[length.toString()] ?? 0;

      for (let index = 0; index < quantityToAdd; index += 1) {
        newCasingRows.push({
          id: createId(),
          drillHoleId,
          // Replaced below, once the whole batch is known.
          sequence: 0,
          length,
          diameter: 100,
          totalLength: 0,
          tubeTypeId: casingEquipment.id,
          hasCentralizer: false,
          centralizerPosition: null,
        });
      }
    });

    if (newCasingRows.length === 0) {
      return;
    }

    /*
     * New joints go to the TOP of the list.
     *
     * The table is rendered from `displayedRows`, which sorts by sequence
     * DESCENDING - so the lowest sequence draws last, at the bottom.
     * Giving new rows sequence 0 therefore put them at the foot of the
     * list, which is the opposite of where a batch belongs.
     *
     * They are numbered above the current maximum instead, and in
     * reverse of the order they were built, so that after the display
     * flips them they read in the same order as the batch panel above:
     * shortest length first.
     */
    const maximumSequence = rows.reduce(
      (maximum, row) => Math.max(maximum, row.sequence),
      0,
    );

    newCasingRows
      .slice()
      .reverse()
      .forEach((row, index) => {
        row.sequence = maximumSequence + index + 1;
      });

    // Existing rows are untouched: nothing is rebuilt, reused or removed.
    const nextRows = prepareRows([...rows, ...newCasingRows]);

    onChange(applyDiameterPolicy(nextRows));

    setBatchQuantities(emptyBatchQuantities());
  }

  function addRow() {
    const displayedFirstRow = rows[0];

    const defaultEquipment =
      casingEquipments.find(
        (equipment) =>
          resolveTubeShape(casingEquipments, equipment.id) === "casing",
      ) ?? casingEquipments[0];

    const wideEquipment = casingEquipments.find(
      (equipment) =>
        resolveTubeShape(casingEquipments, equipment.id) === "wideCasing",
    );

    const newTubeTypeId =
      wideEquipment && displayedFirstRow?.tubeTypeId === wideEquipment.id
        ? wideEquipment.id
        : (defaultEquipment?.id ?? null);

    const maximumSequence = rows.reduce(
      (maximum, row) => Math.max(maximum, row.sequence),
      0,
    );

    const newRow: TubingInterval = {
      id: createId(),
      drillHoleId,
      sequence: maximumSequence + 1,
      length: getDefaultLength(newTubeTypeId),
      diameter: displayedFirstRow?.diameter ?? 100,
      totalLength: 0,
      tubeTypeId: newTubeTypeId,
      hasCentralizer: false,
          centralizerPosition: null,
    };

    const nextRows = prepareRows([...rows, newRow]);

    onChange(applyDiameterPolicy(nextRows));

    // Open the newly added row.
    setExpandedIds((current) => [...current, newRow.id]);
  }

  function removeRow(id: string) {
    const remainingRows = rows.filter((row) => row.id !== id);

    const nextRows = prepareRows(remainingRows);

    onChange(applyDiameterPolicy(nextRows));

    setExpandedIds((current) => current.filter((existing) => existing !== id));
  }

  const displayedRows = [...rows].sort((a, b) => b.sequence - a.sequence);

  return (
    <div className="flex min-w-0 max-h-[calc(100vh-48px)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm print:hidden">
      <div className="flex items-center justify-between p-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900"><LocalizedText messageKey="ui.tubingIntervals" /></h2>
          <p className="text-xs text-slate-500">
            <LocalizedText messageKey="ui.theTableAndDiagramRedrawAutomatically" /></p>
        </div>

        <button
          type="button"
          onClick={addRow}
          disabled={casingEquipments.length === 0}
          className="
            rounded-md bg-slate-900 px-3 py-1.5
            text-xs font-semibold text-white
            hover:bg-slate-800
            disabled:cursor-not-allowed
            disabled:bg-slate-300
          "
        >
          <LocalizedText messageKey="ui.addRow" /></button>
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4">
        <div className="mb-2 flex min-w-0 items-end gap-2 rounded-md border border-slate-200 bg-slate-50 px-2 py-2">
          <div className="shrink-0 pb-1">
            <div className="text-[11px] font-bold text-slate-900"><LocalizedText messageKey="sheet.casing" /></div>

            <div className="text-[9px] text-slate-500">Total: {batchTotal}</div>
          </div>

          <div className="flex min-w-0 flex-1 justify-center gap-1">
            {batchCasingLengths.map((length) => (
              <label
                key={length}
                className="flex w-12 shrink-0 flex-col items-center"
              >
                <span className="mb-0.5 text-[9px] font-semibold text-slate-600">
                  {length.toFixed(2)}
                </span>

                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={batchQuantities[length.toString()] ?? 0}
                  onChange={(event) =>
                    updateBatchQuantity(length, event.target.value)
                  }
                  aria-label={`Casing quantity for ${length.toFixed(2)} metres`}
                  className="
            h-7 w-12 rounded border border-sky-600
            bg-sky-500 px-1 text-center text-xs
            font-bold text-slate-950 outline-none
            focus:border-sky-800 focus:bg-sky-400
          "
                />
              </label>
            ))}
          </div>

          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={applyBatchRows}
              disabled={casingEquipments.length === 0}
              className="
        h-7 rounded bg-slate-900 px-2
        text-[10px] font-semibold text-white
        hover:bg-slate-800
        disabled:cursor-not-allowed
        disabled:bg-slate-300
      "
            >
              <LocalizedText messageKey="ui.apply" /></button>
          </div>
        </div>
        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center">
            <p className="text-sm text-slate-500">
              <LocalizedText messageKey="ui.noTubingIntervalsHaveBeenAdded" /></p>

            <button
              type="button"
              onClick={addRow}
              disabled={casingEquipments.length === 0}
              className="
                mt-3 rounded-md bg-slate-900
                px-3 py-1.5 text-xs font-semibold
                text-white hover:bg-slate-800
                disabled:cursor-not-allowed
                disabled:bg-slate-300
              "
            >
              <LocalizedText messageKey="ui.addFirstRow" /></button>
          </div>
        ) : (
          <div className="space-y-2">
            {displayedRows.map((row) => {
              const collapsed = isCollapsed(row.id);

              const lengthOptions = getLengthOptions(row.tubeTypeId);

              const shape = getTubeShape(row.tubeTypeId);
              const showCentralizerCheckbox = canPlaceCentralizer(shape);
              const colors = intervalCardColors(shape);

              return (
                <div
                  key={row.id}
                  className={`overflow-hidden rounded-lg border ${colors.card}`}
                >
                  <div
                    className={`flex items-center justify-between gap-2 border-b px-3 py-2 ${colors.header}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleCollapsed(row.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 text-xs font-bold text-slate-700">
                        {row.sequence}
                      </span>

                      {isScreen(row.tubeTypeId) && (
                        <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800">
                          <LocalizedText messageKey="sheet.screen" /></span>
                      )}

                      {row.hasCentralizer && (
                        <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                          <LocalizedText messageKey="ui.centralizer" /></span>
                      )}

                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900">
                          Length: {row.length} m · Diameter:{" "}
                          {formatValue(row.diameter)} mm
                        </div>

                        <div className="truncate text-[11px] text-slate-500">
                          {getTubeTypeLabel(row.tubeTypeId)} · Cum. length:{" "}
                          {formatValue(row.totalLength)} m
                          {showCentralizerCheckbox && row.hasCentralizer
                            ? ` · ${t("ui.centralizer")}${
                                row.centralizerPosition
                                  ? ` (${row.centralizerPosition === "lower"
                                    ? feedback.centralizerLower
                                    : row.centralizerPosition === "middle"
                                      ? feedback.centralizerMiddle
                                      : feedback.centralizerUpper})`
                                  : ""
                              }`
                            : ""}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCollapsed(row.id)}
                      className="rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      {collapsed ? t("dynamic.expand") : t("dynamic.collapse")}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      className="rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <LocalizedText messageKey="completion.delete" /></button>
                  </div>

                  {!collapsed && (
                    <div className="p-3">
                      {/*
                        A grid item's min-width defaults to auto, so a
                        <select> will not shrink below the width of its
                        longest <option>. The tubing-type options run to
                        "nameMn / nameEn — screen already added", which
                        pushed the whole field out past the right edge
                        of the panel. min-w-0 on the track and w-full on
                        each control hands the sizing back to the grid.
                      */}
                      <div className="grid grid-cols-[1fr_1fr_1.4fr] gap-2">
                        {/*
                          A reducer is machined for the step between
                          two diameters and is rarely the same length
                          twice, so it is typed rather than picked. It
                          used to fall through to the PVC casing list,
                          which offered only full joints - there was no
                          way to record the fitting actually in hand.
                        */}
                        {usesFreeLength(getTubeShape(row.tubeTypeId)) ? (
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={row.length}
                            onChange={(event) =>
                              updateRow(row.id, "length", event.target.value)
                            }
                            aria-label={t("ui.reducerLengthInMetres")}
                            className="h-9 w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 text-sm"
                          />
                        ) : (
                          <select
                            value={row.length}
                            onChange={(event) =>
                              updateRow(row.id, "length", event.target.value)
                            }
                            aria-label={t("ui.intervalLengthInMetres")}
                            className="h-9 w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 text-sm"
                          >
                            {lengthOptions.map((option) => (
                              <option key={option} value={option}>
                                {option.toFixed(2)}
                              </option>
                            ))}
                          </select>
                        )}

                        {/*
                          Filled in from the hole's upper and lower
                          casing sizes by which side of the reducer
                          this joint is on, and still changeable. The
                          list always carries the value already on the
                          row, so picking from it can never silently
                          discard a size the table has not been given.
                        */}
                        <select
                          value={row.diameter ?? ""}
                          onChange={(event) =>
                            updateRow(row.id, "diameter", event.target.value)
                          }
                          aria-label={t("ui.intervalDiameterInMillimetres")}
                          className="h-9 w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 text-sm"
                        >
                          <option value=""><LocalizedText messageKey="sheet.diameter" /></option>

                          {diameterChoices(
                            tubingSizes,
                            enforcedDiameters,
                            row.diameter,
                          ).map((option) => (
                            <option key={option} value={option}>
                              {option} mm
                            </option>
                          ))}
                        </select>

                        <select
                          value={row.tubeTypeId ?? ""}
                          onChange={(event) =>
                            updateRow(row.id, "tubeTypeId", event.target.value)
                          }
                          aria-label={t("ui.tubingType")}
                          className="h-9 w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 text-xs"
                        >
                          <option value=""><LocalizedText messageKey="ui.selectTubingType" /></option>

                          {/*
                            Every type is selectable on every row.
                            A screen used to be blocked once one row
                            held one, so a string could carry exactly
                            one screened section - but a well is
                            often screened across two aquifers with
                            blank casing between them, and that could
                            not be recorded at all.

                            Nothing downstream assumed one: the
                            diagram's callouts already find each
                            screened group separately, deriveScreenDepths
                            takes the shallowest top and the deepest
                            bottom, and the section totals sum every
                            screen. Only this list was stopping it.
                          */}
                          {casingEquipments.map((equipment) => (
                            <option key={equipment.id} value={equipment.id}>
                              {equipment.nameMn} / {equipment.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>

                      {showCentralizerCheckbox && (
                        <div className="mt-3 space-y-2">
                          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={row.hasCentralizer}
                            disabled={
                              centralizerLimitReached && !row.hasCentralizer
                            }
                            onChange={(event) =>
                              updateRow(
                                row.id,
                                "hasCentralizer",
                                event.target.checked ? "true" : "false",
                              )
                            }
                            className="h-4 w-4 rounded border-slate-300 text-slate-900"
                          />
                            {t("ui.centralizer")}
                          </label>
                        {row.hasCentralizer && (
                          <fieldset className="ml-6 flex flex-wrap gap-3" aria-label={feedback.centralizerPosition}>
                            <legend className="mb-1 text-xs font-semibold text-slate-700">
                              {feedback.centralizerPosition}
                            </legend>
                            {(["lower", "middle", "upper"] as const).map((position) => (
                              <label key={position} className="flex items-center gap-1 text-xs text-slate-700">
                                <input
                                  type="radio"
                                  name={`centralizer-position-${row.id}`}
                                  checked={row.centralizerPosition === position}
                                  onChange={() => updateRow(row.id, "centralizerPosition", position)}
                                />
                                {position === "lower"
                                  ? feedback.centralizerLower
                                  : position === "middle"
                                    ? feedback.centralizerMiddle
                                    : feedback.centralizerUpper}
                              </label>
                            ))}
                            {row.centralizerPosition == null && (
                              <p className="w-full text-[11px] text-amber-700">
                                {feedback.positionNotChosen}
                              </p>
                            )}
                          </fieldset>
                        )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
