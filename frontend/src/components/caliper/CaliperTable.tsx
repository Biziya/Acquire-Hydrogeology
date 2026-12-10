import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useMemo, useRef, useState } from "react";

import { CaliperNumberCell } from "./CaliperNumberCell";
import { formatNumber } from "../../utils/caliperCalculations";

import type { CaliperRow } from "../../types/caliper.types";
import type { EditableCaliperField } from "../../hooks/useCaliper";

const ROW_HEIGHT = 34;
const VIEWPORT_HEIGHT = 560;
const OVERSCAN = 10;

const GRID_TEMPLATE =
  "grid grid-cols-[64px_minmax(90px,1fr)_minmax(90px,1fr)_minmax(120px,1.4fr)_minmax(120px,1.4fr)_48px] items-center gap-2 px-3";

type Props = {
  rows: CaliperRow[];
  onUpdateCell: (
    rowId: string,
    field: EditableCaliperField,
    value: number | null,
  ) => void;
  onAddRow: (afterRowId?: string) => void;
  onRemoveRow: (rowId: string) => void;
};

export function CaliperTable({
  rows,
  onUpdateCell,
  onAddRow,
  onRemoveRow,
}: Props) {
  const { t } = useTranslation();
  const [scrollTop, setScrollTop] = useState(0);
  const [search, setSearch] = useState("");
  const viewportRef = useRef<HTMLDivElement>(null);

  const searchDepth = search.trim() === "" ? null : Number(search.trim());

  const visibleRange = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);

    const end = Math.min(
      rows.length,
      Math.ceil((scrollTop + VIEWPORT_HEIGHT) / ROW_HEIGHT) + OVERSCAN,
    );

    return { start, end };
  }, [scrollTop, rows.length]);

  function jumpToDepth() {
    if (searchDepth === null || !Number.isFinite(searchDepth)) {
      return;
    }

    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    rows.forEach((row, index) => {
      if (row.depth === null) {
        return;
      }

      const distance = Math.abs(row.depth - searchDepth);

      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    const target = Math.max(
      0,
      closestIndex * ROW_HEIGHT - VIEWPORT_HEIGHT / 2 + ROW_HEIGHT,
    );

    viewportRef.current?.scrollTo({ top: target, behavior: "smooth" });
  }

  const visibleRows = rows.slice(visibleRange.start, visibleRange.end);

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            <LocalizedText messageKey="ui.caliperData" /></h2>
          <p className="text-sm text-slate-500">
            {t("dynamic.caliperRows", { count: rows.length })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            value={search}
            placeholder={t("ui.goToDepth")}
            inputMode="decimal"
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                jumpToDepth();
              }
            }}
            className="
              h-9 w-32 rounded-lg border border-slate-300 px-3 text-sm outline-none
              focus:border-blue-500 focus:ring-2 focus:ring-blue-100
            "
          />

          <button
            onClick={jumpToDepth}
            className="h-9 rounded-lg bg-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-300"
          >
            <LocalizedText messageKey="ui.go" /></button>

          <button
            onClick={() => onAddRow()}
            className="h-9 rounded-lg bg-slate-900 px-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <LocalizedText messageKey="ui.addRow" /></button>
        </div>
      </div>

      <div
        className={`${GRID_TEMPLATE} border-b border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-600`}
      >
        <span>#</span>
        <span className="text-right"><LocalizedText messageKey="ui.depthM" /></span>
        <span className="text-right"><LocalizedText messageKey="ui.calMm" /></span>
        <span className="text-right"><LocalizedText messageKey="ui.volumePerStepL" /></span>
        <span className="text-right"><LocalizedText messageKey="ui.cumulativeFromBottomL" /></span>
        <span />
      </div>

      <div
        ref={viewportRef}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        style={{ height: VIEWPORT_HEIGHT }}
        className="relative overflow-auto"
      >
        <div style={{ height: rows.length * ROW_HEIGHT }} className="relative">
          {visibleRows.map((row, offset) => {
            const index = visibleRange.start + offset;

            return (
              <div
                key={row.id}
                style={{
                  position: "absolute",
                  top: index * ROW_HEIGHT,
                  height: ROW_HEIGHT,
                  left: 0,
                  right: 0,
                }}
                className={`
                  ${GRID_TEMPLATE} border-b border-slate-100
                  ${row.isSeed ? "bg-slate-50" : "hover:bg-slate-50"}
                `}
              >
                <span className="text-xs text-slate-400 tabular-nums">
                  {row.isSeed ? "seed" : index}
                </span>

                <CaliperNumberCell
                  value={row.depth}
                  fractionDigits={3}
                  isEdited={row.isEdited}
                  onCommit={(value) => onUpdateCell(row.id, "depth", value)}
                />

                <CaliperNumberCell
                  value={row.caliper}
                  fractionDigits={3}
                  isFilled={row.isFilled}
                  isEdited={row.isEdited}
                  title={
                    row.isFilled
                      ? "Filled from the nearest valid reading (the LAS value was NULL)"
                      : undefined
                  }
                  onCommit={(value) => onUpdateCell(row.id, "caliper", value)}
                />

                <span className="pr-2 text-right text-sm text-slate-600 tabular-nums">
                  {formatNumber(row.stepVolume, 4) || "—"}
                </span>

                <span className="pr-2 text-right text-sm font-medium text-slate-800 tabular-nums">
                  {formatNumber(row.cumulativeVolume, 4) || "—"}
                </span>

                <button
                  onClick={() => onRemoveRow(row.id)}
                  title={t("ui.removeRow")}
                  className="h-7 w-7 rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-slate-200 px-4 py-2 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded border border-amber-300 bg-amber-50" />
          Filled NULL reading
        </span>

        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded border border-blue-300 bg-blue-50" />
          Edited
        </span>

        <span>
          <LocalizedText messageKey="ui.theFirstRowOnlySuppliesThePrevious" /></span>
      </div>
    </div>
  );
}
