import type { FillingMaterialSpec } from "../utils/fillingMaterialSpecs";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";

import type {
  FillingMaterial,
  FillingMaterialType,
} from "../types";
import { NumericInput } from "#shared/form/NumericInput.tsx";
import { MATERIAL_COLOUR, formatDepth } from "../utils/completionMaterial.utils";
import type { IntervalIssue } from "#shared/utils/intervalValidation.ts";

/** One entry of the editor's material-type list. */
export type CompletionMaterialOption = FillingMaterialSpec & {
  value: FillingMaterialType;
};

type CompletionMaterialCardProps = {
  material: FillingMaterial;
  index: number;
  materialCount: number;
  collapsed: boolean;
  materialOptions: CompletionMaterialOption[];
  issuesById?: Map<string, IntervalIssue[]>;
  toggleCollapsed: (id: string) => void;
  deleteMaterial: (id: string) => void;
  updateMaterial: (id: string, patch: Partial<FillingMaterial>) => void;
  updateMaterialType: (id: string, materialType: FillingMaterialType) => void;
};

/** One collapsible material card in the filling-materials editor. */
export function CompletionMaterialCard({
  material,
  index,
  materialCount,
  collapsed,
  materialOptions,
  issuesById,
  toggleCollapsed,
  deleteMaterial,
  updateMaterial,
  updateMaterialType,
}: CompletionMaterialCardProps) {
  const { t, locale } = useTranslation();
  const colour = MATERIAL_COLOUR[material.materialType];

  // The reversed-range check now comes from the page's
  // validation along with every other rule.
  const layerThickness =
    material.fromDepth !== null && material.toDepth !== null
      ? Math.abs(material.toDepth - material.fromDepth)
      : null;

  return (
                <div
                  className="overflow-hidden rounded-lg border bg-slate-50"
                  style={{ borderColor: colour.stroke }}
                >
                  <div className="flex items-center justify-between gap-2 border-b px-3 py-2"
                    style={{ backgroundColor: colour.fill, borderColor: colour.stroke }}>
                    <button
                      type="button"
                      onClick={() => toggleCollapsed(material.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 text-xs font-bold text-slate-700">
                        {materialCount - index}
                      </span>

                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900">
                          {locale === "mn"
                            ? material.nameMn || material.nameEn || t("completion.materialMissing")
                            : locale === "fr"
                              ? ({
                                  gravel: t("sheet.gravel"),
                                  clay: t("sheet.clay"),
                                  cement: t("sheet.cement"),
                                  gelCement: t("sheet.gelCement"),
                                  sand: t("sheet.sand"),
                                } as Record<string, string>)[material.materialType] ?? material.nameEn ?? t("completion.materialMissing")
                              : material.nameEn || material.nameMn || t("completion.materialMissing")}
                        </div>

                        <div className="truncate text-[11px] text-slate-500">
                          {/* Bottom first, matching the inputs. */}
                          {formatDepth(material.toDepth)} m{" to "}
                          {formatDepth(material.fromDepth)} m
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCollapsed(material.id)}
                      className="rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      {collapsed ? t("completion.expand") : t("completion.collapse")}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteMaterial(material.id)}
                      className="rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      {t("completion.delete")}
                    </button>
                  </div>

                  {!collapsed && (
                    <div className="space-y-4 p-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="space-y-1 sm:col-span-2">
                          <span className="block text-[11px] font-semibold text-slate-600">
                            <LocalizedText messageKey="ui.materialType" /></span>

                          <select
                            value={material.materialType}
                            onChange={(event) =>
                              updateMaterialType(
                                material.id,
                                event.target.value as FillingMaterialType,
                              )
                            }
                            className="
                              h-9 w-full rounded-md border
                              border-slate-300 bg-white px-2
                              text-xs outline-none
                              focus:border-blue-500
                              focus:ring-2 focus:ring-blue-100
                            "
                          >
                            {!materialOptions.some((o) => o.value === material.materialType) && (
                              <option value={material.materialType}>{material.nameEn || material.materialType} (legacy)</option>
                            )}
                            {materialOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {locale === "mn"
                                  ? option.nameMn
                                  : locale === "fr"
                                    ? ({
                                        gravel: t("sheet.gravel"),
                                        clay: t("sheet.clay"),
                                        cement: t("sheet.cement"),
                                        gelCement: t("sheet.gelCement"),
                                        sand: t("sheet.sand"),
                                      } as Record<string, string>)[option.value] ?? option.nameEn
                                    : option.nameEn}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="space-y-1">
                          <span className="block text-[11px] font-semibold text-slate-600">
                            {t("completion.englishName")}
                          </span>

                          <input
                            type="text"
                            value={material.nameEn}
                            onChange={(event) =>
                              updateMaterial(material.id, {
                                nameEn: event.target.value,
                              })
                            }
                            className="
                              h-9 w-full rounded-md border
                              border-slate-300 bg-white px-2
                              text-xs outline-none
                              focus:border-blue-500
                              focus:ring-2 focus:ring-blue-100
                            "
                          />
                        </label>

                        <label className="space-y-1">
                          <span className="block text-[11px] font-semibold text-slate-600">
                            {t("completion.mongolianName")}
                          </span>

                          <input
                            type="text"
                            value={material.nameMn}
                            onChange={(event) =>
                              updateMaterial(material.id, {
                                nameMn: event.target.value,
                              })
                            }
                            className="
                              h-9 w-full rounded-md border
                              border-slate-300 bg-white px-2
                              text-xs outline-none
                              focus:border-blue-500
                              focus:ring-2 focus:ring-blue-100
                            "
                          />
                        </label>

                        <label className="space-y-1">
                          <span className="block text-[11px] font-semibold text-slate-600">
                            <LocalizedText messageKey="completion.bottomDepth" /></span>

                          <div className="relative">
                            {/*
                              Filling starts at the bottom of the hole and
                              rises, so this is the end the user enters
                              first - and it is the DEEPER of the two.

                              It is stored in `toDepth`. The database has
                              CHECK (FromDepth <= ToDepth), so the stored
                              columns must stay shallow-then-deep whatever
                              the sheet calls them. The two inputs are
                              mapped onto the columns here rather than
                              flipping the data, which would need a
                              migration and would break every other reader
                              of these rows.

                              A plain number box also dropped the decimal
                              point while typing and accepted negative
                              depths (TC-COM-306, TC-COM-307).
                            */}
                            <NumericInput
                              min={0}
                              value={material.toDepth}
                              aria-label={`${material.nameEn} from bottom depth`}
                              onChange={(value) =>
                                updateMaterial(material.id, {
                                  toDepth: value,
                                })
                              }
                              placeholder={t("completion.bottomDepth")}
                              className="
                                h-9 w-full rounded-md border
                                border-[var(--color-rule)] bg-white px-2
                                pr-8 text-xs tabular outline-none
                                focus:border-[var(--color-accent)]
                              "
                            />

                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">
                              m
                            </span>
                          </div>
                        </label>

                        <label className="space-y-1">
                          <span className="block text-[11px] font-semibold text-slate-600">
                            <LocalizedText messageKey="completion.topDepth" /></span>

                          <div className="relative">
                            {/* The shallower end, stored in `fromDepth`. */}
                            <NumericInput
                              min={0}
                              value={material.fromDepth}
                              aria-label={`${material.nameEn} to depth`}
                              onChange={(value) =>
                                updateMaterial(material.id, {
                                  fromDepth: value,
                                })
                              }
                              placeholder={t("completion.topDepth")}
                              className="
                                h-9 w-full rounded-md border
                                border-[var(--color-rule)] bg-white px-2
                                pr-8 text-xs tabular outline-none
                                focus:border-[var(--color-accent)]
                              "
                            />

                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">
                              m
                            </span>
                          </div>
                        </label>
                      </div>

                      {layerThickness !== null && (
                        <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
                          Layer thickness:{" "}
                          <span className="font-semibold text-slate-900">
                            {layerThickness.toFixed(2)} m
                          </span>
                        </div>
                      )}

                      {/*
                        The page's validation, shown on the card it
                        belongs to. The editor used to carry its own
                        two hints while Save ignored both, so an
                        overlap, a zero-thickness range and a half
                        filled interval all saved regardless
                        (TC-COM-309 to 312).
                      */}
                      {(issuesById?.get(material.id) ?? []).map(
                        (issue, issueIndex) => (
                          <div
                            key={issueIndex}
                            className={`rounded-md border px-3 py-2 text-xs font-medium ${
                              issue.severity === "error"
                                ? "border-[color-mix(in_srgb,var(--color-danger)_30%,white)] bg-[var(--color-danger-soft)] text-[var(--color-danger)]"
                                : "border-[color-mix(in_srgb,var(--color-amber)_30%,white)] bg-[var(--color-amber-soft)] text-[var(--color-amber)]"
                            }`}
                          >
                            {issue.message}
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </div>
  );
}
