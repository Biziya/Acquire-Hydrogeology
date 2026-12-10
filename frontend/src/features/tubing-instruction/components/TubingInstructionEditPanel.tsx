import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";

import type { CasingEquipment, ScreenMaterial, Supplier, TubingSize } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import type { SaveStatus } from "#shared/hooks/useSaveStatus.ts";

import type { TubingInstructionModel, TubingInterval } from "../types.ts";

import { Button } from "#shared/ui/Button.tsx";
import { StatusBanner } from "#shared/ui/StatusBanner.tsx";
import type { useTubingInstruction } from "../hooks/useTubingInstruction";
import { deriveScreenDepths } from "../utils/deriveScreenDepths";
import type { CasingLengthRow } from "../utils/casingLengthOptions.ts";
import { TubingSectionTotals } from "./TubingSectionTotals";
import { TubingComponentSummary } from "./TubingComponentSummary";
import { TubingBottomDepthField } from "./TubingBottomDepthField.tsx";
import { TubingIntervalEditor } from "./TubingIntervalEditor";

interface Props {
  totalsIntervals: TubingInterval[];
  totalsTubingBottomDepth: number | null;
  subPurpose: string | null;
  activeTubingInstruction: TubingInstructionModel;
  generalInfo: GeneralInfo;
  casingEquipments: CasingEquipment[];
  suppliers: Supplier[];
  screenMaterials: ScreenMaterial[];
  tubingSizes: TubingSize[];
  casingLengths: CasingLengthRow[];
  instructionDepth: number | null;
  isEditing: boolean;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  validationErrors: string[];
  status: SaveStatus;
  handleSave: () => Promise<void>;
  handleCancel: () => void;
  clearStatus: () => void;
  startEditing: () => void;
  updateReportField: ReturnType<typeof useTubingInstruction>["updateReportField"];
  setIntervals: (rows: TubingInterval[]) => void;
}

/** The column beside the sheet: totals, Save/Cancel/Edit, and the editing controls. */
export function TubingInstructionEditPanel({
  totalsIntervals,
  totalsTubingBottomDepth,
  subPurpose,
  activeTubingInstruction,
  generalInfo,
  casingEquipments,
  suppliers,
  screenMaterials,
  tubingSizes,
  casingLengths,
  instructionDepth,
  isEditing,
  isSaving,
  hasUnsavedChanges,
  validationErrors,
  status,
  handleSave,
  handleCancel,
  clearStatus,
  startEditing,
  updateReportField,
  setIntervals,
}: Props) {
  return (
    <div className="sticky top-6 max-h-[calc(100vh-48px)] space-y-2 overflow-auto print:hidden">
      {/*
        Beside the sheet, not on it. The printed sheet is a fixed
        A4 box with its footer pinned to the bottom, so there is
        no room on it for seven more lines - they were clipped and
        drew over the footer. Here the column scrolls.
      */}
      <TubingSectionTotals
        intervals={totalsIntervals}
        casingEquipments={casingEquipments}
        tubingBottomDepth={totalsTubingBottomDepth}
        subPurpose={subPurpose}
      />

      <TubingComponentSummary
        intervals={activeTubingInstruction.intervals}
        casingEquipments={casingEquipments}
        generalInfo={generalInfo}
        suppliers={suppliers}
        screenMaterials={screenMaterials}
      />

      <div className="flex flex-wrap items-center gap-2">
        {isEditing ? (
          <>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={
                isSaving ||
                validationErrors.length > 0 ||
                !hasUnsavedChanges
              }
            >
              {isSaving ? "Saving…" : "Save"}
            </Button>

            <Button
              variant="quiet"
              size="sm"
              onClick={handleCancel}
              disabled={isSaving}
            >
              <LocalizedText messageKey="action.cancel" /></Button>

            {hasUnsavedChanges && (
              <span className="text-[11px] text-[var(--color-amber)]">
                <LocalizedText messageKey="ui.unsavedChanges" /></span>
            )}
          </>
        ) : (
          /*
           * Once Cancel actually takes effect there has to be a way
           * back in, or the sheet is stranded read-only until the
           * page is reloaded.
           */
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              clearStatus();
              startEditing();
            }}
            disabled={!activeTubingInstruction}
          >
            <LocalizedText messageKey="action.edit" /></Button>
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
      {/* All editing controls are disabled until Edit is clicked. */}
      <fieldset disabled={!isEditing || isSaving} className="contents">
      <TubingBottomDepthField
        activeTubingInstruction={activeTubingInstruction}
        instructionDepth={instructionDepth}
        updateReportField={updateReportField}
      />

      <TubingIntervalEditor
        rows={activeTubingInstruction.intervals}
        onChange={(rows) => {
          setIntervals(rows);

          const { screenTopDepth, screenBottomDepth } = deriveScreenDepths(
            rows,
            casingEquipments,
            activeTubingInstruction.tubingBottomDepth,
          );

          updateReportField("screenTopDepth", screenTopDepth);
          updateReportField("screenBottomDepth", screenBottomDepth);
        }}
        casingEquipments={casingEquipments}
        drillHoleId={activeTubingInstruction.drillHoleId}
        allocatedCentralizers={generalInfo?.numberOfCentraliser ?? null}
        upperCasingDn={generalInfo?.nominalDiameterUpperCasing ?? null}
        lowerCasingDn={generalInfo?.nominalDiameterLowerCasing ?? null}
        hasReducer={generalInfo?.isCrossoverReducer}
        tubingSizes={tubingSizes}
        casingLengths={casingLengths}
        /*
         * The length table names its supplier in free text while
         * the hole stores an id, so the name is looked up here and
         * matched on. A hole with no supplier set gets every
         * length rather than none.
         */
        casingSupplierName={
          suppliers.find(
            (item) => item.id === generalInfo?.upperCasingSupplierId,
          )?.name ?? null
        }
        screenSupplierName={
          suppliers.find(
            (item) => item.id === generalInfo?.screenSupplierId,
          )?.name ?? null
        }
        bottomCapSupplierName={
          suppliers.find((item) => item.id === generalInfo?.bottomCapSupplierId)?.name ?? null
        }
        headCapSupplierName={
          suppliers.find((item) => item.id === generalInfo?.headCapSupplierId)?.name ?? null
        }
      />
      </fieldset>
    </div>
  );
}
