import { SUPPORTED_FILLING_MATERIALS, type FillingMaterialSpecMap } from "../../utils/fillingMaterialSpecs";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useEffect, useState } from "react";

import type {
  FillingMaterial,
  FillingMaterialType,
} from "../../types/completionInstruction.types";
import { createId } from "#shared/utils/createId.ts";
import { NumericInput } from "#shared/form/NumericInput.tsx";
import { MATERIAL_COLOUR } from "./completionMaterial.utils";
import type { IntervalIssue } from "#shared/utils/intervalValidation.ts";

type CompletionMaterialEditorProps = {
  materials: FillingMaterial[];
  materialSpecs: FillingMaterialSpecMap;
  firstMaterialBottomDepthM?: number | null;
  onChange: (materials: FillingMaterial[]) => void;
  /**
   * Validation messages keyed by material id. Supplied by the page so
   * the same rules govern the editor and the Save button — previously
   * the editor hinted at a reversed range while Save stayed enabled
   * (TC-COM-308).
   */
  issuesById?: Map<string, IntervalIssue[]>;
};

/**
 * A blank material, carrying on from where the previous one stopped.
 *
 * The hole is filled from the bottom upwards, one zone resting on the
 * one below it, so a new zone begins at the top of the previous zone.
 * That is the "Bottom depth" box on the card.
 *
 * Mind the label-to-column mapping, which is deliberately crossed over
 * (see the inputs further down): "Bottom depth" is the DEEPER end
 * and is stored in `toDepth`, while "Top depth" is the shallower end and
 * is stored in `fromDepth`. So the new card's From takes the previous
 * card's To, which in stored terms is `toDepth = previous.fromDepth`.
 *
 * `previousMaterial` is the one at the head of the list, because new
 * materials are prepended. A previous zone with no top depth entered
 * yet leaves the new From blank rather than seeding a guess.
 */
function createDefaultMaterial(
  previousMaterial: FillingMaterial | undefined,
  materialType: FillingMaterialType,
  spec: NonNullable<FillingMaterialSpecMap[FillingMaterialType]>,
  firstMaterialBottomDepthM: number | null,
): FillingMaterial {
  return {
    id: createId(),
    materialType,
    nameMn: spec.nameMn,
    nameEn: spec.nameEn,
    fromDepth: null,
    toDepth: previousMaterial
      ? (previousMaterial.fromDepth ?? null)
      : firstMaterialBottomDepthM,
  };
}

function formatDepth(value: number | null): string {
  return value === null ? "?" : value.toString();
}

export function CompletionMaterialEditor({
  materials,
  materialSpecs,
  firstMaterialBottomDepthM = null,
  onChange,
  issuesById,
}: CompletionMaterialEditorProps) {
  const { t, locale } = useTranslation();
  const materialOptions = SUPPORTED_FILLING_MATERIALS
    .filter((type) => materialSpecs[type] !== undefined)
    .map((type) => ({ value: type, ...materialSpecs[type]! }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const [collapsedIds, setCollapsedIds] = useState<string[]>(() =>
    materials.map((material) => material.id),
  );

  useEffect(() => {
    const materialIds = new Set(materials.map((material) => material.id));

    setCollapsedIds((currentIds) =>
      currentIds.filter((id) => materialIds.has(id)),
    );
  }, [materials]);

  function isCollapsed(id: string): boolean {
    return collapsedIds.includes(id);
  }

  function toggleCollapsed(id: string) {
    setCollapsedIds((currentIds) =>
      currentIds.includes(id)
        ? currentIds.filter((item) => item !== id)
        : [...currentIds, id],
    );
  }

  function updateMaterial(id: string, patch: Partial<FillingMaterial>) {
    const updatedMaterials = materials.map((material) =>
      material.id === id
        ? {
            ...material,
            ...patch,
          }
        : material,
    );

    onChange(updatedMaterials);
  }

  function updateMaterialType(id: string, materialType: FillingMaterialType) {
    const selectedOption = materialOptions.find(
      (option) => option.value === materialType,
    );

    if (!selectedOption) return;
    updateMaterial(id, {
      materialType,
      nameEn: selectedOption.nameEn,
      nameMn: selectedOption.nameMn,
    });
  }

  function addMaterial() {
    const defaultOption = materialOptions.find((o) => o.value === "cement") ?? materialOptions[0];
    if (!defaultOption) return;
    const newMaterial = createDefaultMaterial(
      materials[0],
      defaultOption.value,
      defaultOption,
      firstMaterialBottomDepthM !== null &&
        Number.isFinite(firstMaterialBottomDepthM) &&
        firstMaterialBottomDepthM >= 0
        ? firstMaterialBottomDepthM
        : null,
    );

    onChange([newMaterial, ...materials]);

    // Keep the newly created material expanded.
    setCollapsedIds((currentIds) =>
      currentIds.filter((id) => id !== newMaterial.id),
    );
  }

  function deleteMaterial(id: string) {
    onChange(materials.filter((material) => material.id !== id));

    setCollapsedIds((currentIds) => currentIds.filter((item) => item !== id));
  }

  /**
   * Deepest first, which is the order the hole is actually filled.
   *
   * This used to sort ascending on `fromDepth`. That was right when
   * `fromDepth` was the first box on the card, but the boxes were
   * relabelled: "Bottom depth" writes `toDepth` and "Top depth"
   * writes `fromDepth`, because the database requires the stored pair
   * to stay shallow-then-deep. So the sort was ordering by the second
   * box, and the list came out surface-first while the cards read
   * bottom-first.
   *
   * Sorting on `toDepth` descending puts gravel at the top and the
   * head cement at the foot — the sequence the work happens in, and
   * the order the Completion Report numbers its phases.
   */
  function sortByDepth() {
    const sortedMaterials = [...materials].sort(
      (firstMaterial, secondMaterial) => {
        // Half-filled materials sink to the bottom either way.
        if (firstMaterial.toDepth === null && secondMaterial.toDepth === null) {
          return 0;
        }

        if (firstMaterial.toDepth === null) {
          return 1;
        }

        if (secondMaterial.toDepth === null) {
          return -1;
        }

        return secondMaterial.toDepth - firstMaterial.toDepth;
      },
    );

    onChange(sortedMaterials);
  }

  return (
    <div className="flex max-h-[calc(100vh-48px)] flex-col rounded-xl border border-slate-200 bg-white shadow-sm print:hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-5">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            <LocalizedText messageKey="ui.fillingMaterials" /></h2>

          <p className="text-xs text-slate-500">
            <LocalizedText messageKey="ui.theCompletionDiagramRedrawsAutomatically" /></p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={sortByDepth}
            disabled={materials.length < 2}
            className="
              rounded-md bg-slate-100 px-3 py-1.5
              text-xs font-semibold text-slate-700
              hover:bg-slate-200
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <LocalizedText messageKey="ui.sortByDepth" /></button>

          <button
            type="button"
            onClick={addMaterial}
            disabled={materialOptions.length === 0}
            className="
              rounded-md bg-slate-900 px-3 py-1.5
              text-xs font-semibold text-white
              hover:bg-slate-800
            "
          >
            <LocalizedText messageKey="ui.addMaterial" /></button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {materials.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center">
            <h3 className="text-sm font-semibold text-slate-700">
              <LocalizedText messageKey="ui.noFillingMaterials" /></h3>

            <p className="mt-1 text-xs text-slate-500">
              <LocalizedText messageKey="ui.addAMaterialToBeginBuildingThe" /></p>

            <button
              type="button"
              onClick={addMaterial}
            disabled={materialOptions.length === 0}
              className="
                mt-4 rounded-md bg-slate-900 px-3 py-1.5
                text-xs font-semibold text-white
                hover:bg-slate-800
              "
            >
              <LocalizedText messageKey="ui.addFirstMaterial" /></button>
          </div>
        ) : (
          <div className="space-y-2">
            {materials.map((material, index) => {
              const collapsed = isCollapsed(material.id);
              const colour = MATERIAL_COLOUR[material.materialType];

              // The reversed-range check now comes from the page's
              // validation along with every other rule.
              const layerThickness =
                material.fromDepth !== null && material.toDepth !== null
                  ? Math.abs(material.toDepth - material.fromDepth)
                  : null;

              return (
                <div
                  key={material.id}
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
                        {materials.length - index}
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
            })}
          </div>
        )}
      </div>
    </div>
  );
}
