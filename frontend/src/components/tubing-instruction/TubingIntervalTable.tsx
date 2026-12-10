import { useTranslation } from "#shared/i18n/useTranslation.ts";
// src/components/tubing-instruction/TubingIntervalTable.tsx

import type { TubingInterval } from "../../types/tubingInstruction.types";
import type { CasingEquipment } from "#shared/types/common.types.ts";
import { resolveTubeShape, type TubeShape } from "#features/well-diagram/utils/casingEquipment.ts";

interface Props {
  rows: TubingInterval[];
  casingEquipments: CasingEquipment[];
}

/*
 * Row fill by tube shape, not by equipment id. The previous `row.tubeTypeId
 * === "3"` hardcoded a reference-data id, which silently colours the wrong
 * rows as soon as the equipment table is reseeded.
 */
const ROW_BACKGROUND: Record<TubeShape, string> = {
  screen: "bg-[#ccc]",
  bottomCap: "bg-[#8ab4d8]",
  headCap: "bg-[#8ab4d8]",
  casing: "bg-[#00a9e8]",
  /*
   * The reducer, orange as in the masterfile. It is the one row that
   * says where the string steps from the upper diameter to the lower,
   * and in the same blue as the pipe either side of it there was
   * nothing to see.
   */
  wideCasing: "bg-[#f59e0b]",
  centraliser: "bg-[#00a9e8]",
  unknown: "bg-[#00a9e8]",
};

const MAX_ROWS_PER_TABLE = 40;

function formatNumber(value: number | null | undefined) {
  if (value === undefined || value === null) return "";
  return value.toFixed(2);
}

/** Position selected for this interval, not inferred from the diagram. */
function centralizerPositionLetter(
  position: TubingInterval["centralizerPosition"],
): "U" | "M" | "L" | null {
  switch (position) {
    case "upper":
      return "U";
    case "middle":
      return "M";
    case "lower":
      return "L";
    default:
      return null;
  }
}

function TubingIntervalMiniTable({
  rows,
  casingEquipments,
}: {
  rows: TubingInterval[];
  casingEquipments: CasingEquipment[];
}) {
  const { t } = useTranslation();
  return (
    <div className="w-full border-2 border-black bg-white">
      <div className="grid w-full grid-cols-[26px_0.8fr_1fr_1.2fr] border-b-2 border-black text-center font-bold">
        <div className="flex items-center justify-center border-r border-black py-1">
          №
        </div>

        <div className="flex items-center justify-center border-r border-black px-1 py-1">
          {t("sheet.length")}
        </div>

        <div className="flex items-center justify-center border-r border-black px-1 py-1">
          {t("sheet.diameterMm")}
        </div>

        <div className="flex items-center justify-center px-1 py-1">
          {t("sheet.cumulativeLength")}
        </div>
      </div>

      {rows.map((row) => {
        const rowBackground =
          ROW_BACKGROUND[resolveTubeShape(casingEquipments, row.tubeTypeId)];

        return (
          <div
            key={row.id}
            className="grid w-full grid-cols-[26px_0.8fr_1fr_1.2fr] border-b border-black text-center last:border-b-0"
          >
            <div className="flex items-center justify-center border-r border-black bg-white py-[3px] font-bold">
              {row.sequence}
            </div>

            <div
              className={[
                "relative flex items-center justify-center border-r border-black py-[3px] font-bold",
                rowBackground,
              ].join(" ")}
            >
              {row.hasCentralizer && (
                <span
                  className="pointer-events-none absolute left-[3px] top-1/2 flex -translate-y-1/2 items-center gap-[2px]"
                  title={
                    row.centralizerPosition
                      ? `Centraliser: ${row.centralizerPosition}`
                      : "Centraliser: position not recorded"
                  }
                >
                  <span className="h-[7px] w-[9px] bg-black" />
                  {centralizerPositionLetter(row.centralizerPosition) && (
                    <span className="text-[9px] font-extrabold leading-none text-black">
                      {centralizerPositionLetter(row.centralizerPosition)}
                    </span>
                  )}
                </span>
              )}
              <span className={row.hasCentralizer ? "ml-auto pr-[3px]" : ""}>
                {formatNumber(row.length)}
              </span>
            </div>

            <div className="flex items-center justify-center border-r border-black py-[3px]">
              {row.diameter ?? ""}
            </div>

            <div className="flex items-center justify-center py-[3px]">
              {formatNumber(row.totalLength)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TubingIntervalTable({ rows, casingEquipments }: Props) {
  // Sort before splitting, so the deepest rows fill the first table and the
  // split happens at a real boundary in the string rather than mid-way
  // through an unsorted array.
  const displayedRows = [...rows].sort((a, b) => b.sequence - a.sequence);

  const shouldSplit = displayedRows.length > MAX_ROWS_PER_TABLE;

  const firstTableRows = shouldSplit
    ? displayedRows.slice(0, MAX_ROWS_PER_TABLE)
    : displayedRows;

  const secondTableRows = shouldSplit
    ? displayedRows.slice(MAX_ROWS_PER_TABLE)
    : [];

  return (
    <div className="h-full w-full pt-5 pr-4 text-[10.5px] leading-none">
      {!shouldSplit ? (
        <TubingIntervalMiniTable
          rows={firstTableRows}
          casingEquipments={casingEquipments}
        />
      ) : (
        <div className="grid w-full grid-cols-2 gap-3">
          <TubingIntervalMiniTable
            rows={firstTableRows}
            casingEquipments={casingEquipments}
          />
          <TubingIntervalMiniTable
            rows={secondTableRows}
            casingEquipments={casingEquipments}
          />
        </div>
      )}
    </div>
  );
}
