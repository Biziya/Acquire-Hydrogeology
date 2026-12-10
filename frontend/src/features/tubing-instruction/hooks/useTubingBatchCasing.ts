import { useState } from "react";

import type { CasingEquipment } from "#shared/types/common.types.ts";

import type { TubingInterval } from "../types";

import { PVC_CASING_LENGTH_OPTIONS } from "#shared/types/common.types.ts";
import { createId } from "#shared/utils/createId.ts";
import { resolveTubeShape } from "#features/well-diagram/utils/casingEquipment.ts";
import {
  casingLengthOptions,
  type CasingLengthRow,
} from "../utils/casingLengthOptions.ts";
import { prepareRows } from "../utils/tubingIntervalRows.ts";

type BatchQuantities = Record<string, number>;

interface Options {
  rows: TubingInterval[];
  casingEquipments: CasingEquipment[];
  drillHoleId: string;
  casingLengths: CasingLengthRow[];
  casingSupplierName: string | null;
  applyDiameterPolicy: (nextRows: TubingInterval[]) => TubingInterval[];
  onChange: (rows: TubingInterval[]) => void;
}

/** The "add N casing joints of each length" batch panel's state and actions. */
export function useTubingBatchCasing({
  rows,
  casingEquipments,
  drillHoleId,
  casingLengths,
  casingSupplierName,
  applyDiameterPolicy,
  onChange,
}: Options) {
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

  const batchTotal = batchCasingLengths.reduce(
    (total, length) => total + (batchQuantities[length.toString()] ?? 0),
    0,
  );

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

  return {
    batchCasingLengths,
    batchQuantities,
    batchTotal,
    updateBatchQuantity,
    applyBatchRows,
  };
}
