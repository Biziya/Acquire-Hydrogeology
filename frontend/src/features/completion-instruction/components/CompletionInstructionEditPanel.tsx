import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { Button } from "#shared/ui/Button.tsx";
import { StatusBanner } from "#shared/ui/StatusBanner.tsx";
import type { SaveStatus } from "#shared/hooks/useSaveStatus.ts";
import type { IntervalValidation } from "#shared/utils/intervalValidation.ts";

import type { FillingMaterial } from "../types";
import type { FillingMaterialSpecMap } from "../utils/fillingMaterialSpecs";
import { CompletionMaterialEditor } from "./CompletionMaterialEditor";

type CompletionInstructionEditPanelProps = {
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  materialValidation: IntervalValidation;
  status: SaveStatus;
  unsupportedMaterialTypes: string[];
  firstMaterialBottomDepthM: number | null;
  materialSpecs: FillingMaterialSpecMap;
  fillingMaterials: FillingMaterial[];
  onSave: () => Promise<void>;
  clearStatus: () => void;
  cancelEditing: () => void;
  setFillingMaterials: (materials: FillingMaterial[]) => void;
};

/** The sticky side panel: save / revert, status banners and the material editor. */
export function CompletionInstructionEditPanel({
  isSaving,
  hasUnsavedChanges,
  materialValidation,
  status,
  unsupportedMaterialTypes,
  firstMaterialBottomDepthM,
  materialSpecs,
  fillingMaterials,
  onSave: handleSave,
  clearStatus,
  cancelEditing,
  setFillingMaterials,
}: CompletionInstructionEditPanelProps) {
  return (
        <div className="sticky top-6 max-h-[calc(100vh-48px)] space-y-2 overflow-y-auto print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={
                isSaving || !materialValidation.canSave || !hasUnsavedChanges
              }
            >
              {isSaving ? <LocalizedText messageKey="dynamic.saveProgress" /> : <LocalizedText messageKey="dynamic.save" />}
            </Button>

            {/* TC-COM-410: there was no Cancel on this page at all. */}
            <Button
              variant="quiet"
              size="sm"
              onClick={() => {
                clearStatus();
                cancelEditing();
              }}
              disabled={isSaving || !hasUnsavedChanges}
            >
              <LocalizedText messageKey="ui.revert" /></Button>

            {hasUnsavedChanges && (
              <span className="text-[11px] text-[var(--color-amber)]">
                <LocalizedText messageKey="ui.unsavedChanges" /></span>
            )}
          </div>

          {status.kind === "saved" && (
            <StatusBanner tone="success">{status.message}</StatusBanner>
          )}

          {status.kind === "error" && (
            <StatusBanner
              tone="error"
              action={{ label: "Try again", onClick: () => void handleSave() }}
            >
              {status.message}
            </StatusBanner>
          )}

          {!materialValidation.canSave && (
            <StatusBanner tone="error">
              <LocalizedText messageKey="ui.fixTheHighlightedMaterialsBeforeSaving" /></StatusBanner>
          )}

          {unsupportedMaterialTypes.length > 0 && (
            <StatusBanner tone="error">
              Missing material specifications in Reference Tables for: {unsupportedMaterialTypes.join(", ")}.
              Material calculations cannot be printed until these types are resolved.
            </StatusBanner>
          )}
          <CompletionMaterialEditor
            firstMaterialBottomDepthM={firstMaterialBottomDepthM}
            materialSpecs={materialSpecs}
            materials={fillingMaterials}
            onChange={setFillingMaterials}
            issuesById={materialValidation.issuesById}
          />
        </div>
  );
}
