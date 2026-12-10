import { SUPPORTED_FILLING_MATERIALS, type FillingMaterialSpecMap } from "../utils/fillingMaterialSpecs";
import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useEffect, useState } from "react";

import type {
  FillingMaterial,
  FillingMaterialType,
} from "../types";
import { createDefaultMaterial } from "../utils/completionMaterial.utils";
import type { IntervalIssue } from "#shared/utils/intervalValidation.ts";
import { CompletionMaterialCard } from "./CompletionMaterialCard";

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

export function CompletionMaterialEditor({
  materials,
  materialSpecs,
  firstMaterialBottomDepthM = null,
  onChange,
  issuesById,
}: CompletionMaterialEditorProps) {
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
            {materials.map((material, index) => (
              <CompletionMaterialCard
                key={material.id}
                material={material}
                index={index}
                materialCount={materials.length}
                collapsed={isCollapsed(material.id)}
                materialOptions={materialOptions}
                issuesById={issuesById}
                toggleCollapsed={toggleCollapsed}
                deleteMaterial={deleteMaterial}
                updateMaterial={updateMaterial}
                updateMaterialType={updateMaterialType}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
