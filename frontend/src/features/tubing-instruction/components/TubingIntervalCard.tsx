import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { tubingFeedbackLabels } from "#shared/i18n/tubingFeedbackLabels.ts";
import { useTranslation } from "#shared/i18n/useTranslation.ts";

import type { CasingEquipment } from "#shared/types/common.types.ts";

import type { TubingInterval } from "../types";

import {
  isScreenShape,
  type resolveTubeShape,
} from "#features/well-diagram/utils/casingEquipment.ts";
import { diameterChoices } from "../utils/tubingDiameters.ts";
import { usesFreeLength } from "../utils/tubingLengthInput.ts";
import { formatValue, type intervalCardColors } from "../utils/tubingIntervalInput.ts";
import type { TubingIntervalField } from "../utils/tubingIntervalRows.ts";

interface Props {
  row: TubingInterval;
  collapsed: boolean;
  lengthOptions: number[];
  shape: ReturnType<typeof resolveTubeShape>;
  showCentralizerCheckbox: boolean;
  colors: ReturnType<typeof intervalCardColors>;
  tubeTypeLabel: string;
  casingEquipments: CasingEquipment[];
  tubingSizes: { nominalDn?: number | null }[];
  enforcedDiameters: Parameters<typeof diameterChoices>[1];
  centralizerLimitReached: boolean;
  onToggleCollapsed: () => void;
  onRemove: () => void;
  onUpdate: (field: TubingIntervalField, value: string) => void;
}

/** One tubing interval: a collapsible header and, when open, its fields. */
export function TubingIntervalCard({
  row,
  collapsed,
  lengthOptions,
  shape,
  showCentralizerCheckbox,
  colors,
  tubeTypeLabel,
  casingEquipments,
  tubingSizes,
  enforcedDiameters,
  centralizerLimitReached,
  onToggleCollapsed,
  onRemove,
  onUpdate,
}: Props) {
  const { t, locale } = useTranslation();
  const feedback = tubingFeedbackLabels[locale];

  return (
    <div
      className={`overflow-hidden rounded-lg border ${colors.card}`}
    >
      <div
        className={`flex items-center justify-between gap-2 border-b px-3 py-2 ${colors.header}`}
      >
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 text-xs font-bold text-slate-700">
            {row.sequence}
          </span>

          {isScreenShape(shape) && (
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
              {tubeTypeLabel} · Cum. length:{" "}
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
          onClick={onToggleCollapsed}
          className="rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
        >
          {collapsed ? t("dynamic.expand") : t("dynamic.collapse")}
        </button>
        <button
          type="button"
          onClick={onRemove}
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
            {usesFreeLength(shape) ? (
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={row.length}
                onChange={(event) =>
                  onUpdate("length", event.target.value)
                }
                aria-label={t("ui.reducerLengthInMetres")}
                className="h-9 w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 text-sm"
              />
            ) : (
              <select
                value={row.length}
                onChange={(event) =>
                  onUpdate("length", event.target.value)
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
                onUpdate("diameter", event.target.value)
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
                onUpdate("tubeTypeId", event.target.value)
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
                  onUpdate(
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
                      onChange={() => onUpdate("centralizerPosition", position)}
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
}
