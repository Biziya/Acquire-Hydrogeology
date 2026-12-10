import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useEffect, useState } from "react";

import type { CasingEquipment } from "#shared/types/common.types.ts";

import type { TubingInterval } from "../types";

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
import { assignDiameters } from "../utils/tubingDiameters.ts";
import { canPlaceCentralizer } from "../utils/tubingCentralizer.ts";
import {
  casingLengthOptions,
  capLengthOptions,
  type CasingLengthRow,
} from "../utils/casingLengthOptions.ts";
import { intervalCardColors } from "../utils/tubingIntervalInput.ts";
import {
  applyCasingTypePolicy,
  applyIntervalFieldChange,
  prepareRows,
  recalculateTotalLengths,
  type TubingIntervalField,
} from "../utils/tubingIntervalRows.ts";
import { useTubingBatchCasing } from "../hooks/useTubingBatchCasing.ts";
import { TubingBatchCasingPanel } from "./TubingBatchCasingPanel.tsx";
import { TubingIntervalCard } from "./TubingIntervalCard.tsx";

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
  // No reducer in General Info means that lower and upper nominal DNs are identical.
  // If the reducer is Yes, the existing physical reducer position divides the two sizes.
  const enforcedDiameters = {
    upper: upperCasingDn,
    lower: hasReducer === false ? upperCasingDn : lowerCasingDn,
  };

  const applyDiameterPolicy = (nextRows: TubingInterval[]) => {
    const corrected = applyCasingTypePolicy(nextRows, casingEquipments, hasReducer);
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

  const {
    batchCasingLengths,
    batchQuantities,
    batchTotal,
    updateBatchQuantity,
    applyBatchRows,
  } = useTubingBatchCasing({
    rows,
    casingEquipments,
    drillHoleId,
    casingLengths,
    casingSupplierName,
    applyDiameterPolicy,
    onChange,
  });

  const [expandedIds, setExpandedIds] = useState<string[]>([]);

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

  function updateRow(
    id: string,
    field: TubingIntervalField,
    value: string,
  ) {
    const updatedRows: TubingInterval[] = rows.map((row): TubingInterval => {
      if (row.id !== id) {
        return row;
      }

      return applyIntervalFieldChange(row, field, value, {
        getTubeShape,
        getLengthOptions,
        getDefaultLength,
      });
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
        <TubingBatchCasingPanel
          batchCasingLengths={batchCasingLengths}
          batchQuantities={batchQuantities}
          batchTotal={batchTotal}
          disabled={casingEquipments.length === 0}
          onQuantityChange={updateBatchQuantity}
          onApply={applyBatchRows}
        />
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
                <TubingIntervalCard
                  key={row.id}
                  row={row}
                  collapsed={collapsed}
                  lengthOptions={lengthOptions}
                  shape={shape}
                  showCentralizerCheckbox={showCentralizerCheckbox}
                  colors={colors}
                  tubeTypeLabel={getTubeTypeLabel(row.tubeTypeId)}
                  casingEquipments={casingEquipments}
                  tubingSizes={tubingSizes}
                  enforcedDiameters={enforcedDiameters}
                  centralizerLimitReached={centralizerLimitReached}
                  onToggleCollapsed={() => toggleCollapsed(row.id)}
                  onRemove={() => removeRow(row.id)}
                  onUpdate={(field, value) => updateRow(row.id, field, value)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
