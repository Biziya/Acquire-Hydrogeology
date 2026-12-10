import { AppCheckbox } from "#shared/form/AppCheckbox.tsx";
import { AppSelect } from "#shared/form/AppSelect.tsx";
import { GeneralInfoCard } from "../GeneralInfoCard";
import { GeneralInfoRow, ReadValue } from "../GeneralInfoRow";

import type { Diameter, Rig } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import { NumericInput } from "#shared/form/NumericInput.tsx";

type DrillingCoringCardProps = {
  isEditing: boolean;
  generalInfo: GeneralInfo | null;
  rigs: Rig[];
  drillingDiameters: Diameter[];
  isDrillingDiametersLoading: boolean;
  onChangeValue: (
    rowId: keyof GeneralInfo,
    value: string | number | boolean | undefined,
  ) => void;
  rigInvalid?: boolean;
  diameterInvalid?: boolean;
  invalidFields?: ReadonlySet<keyof GeneralInfo>;
};

/** Matches AppInput, so the numeric fields look like their neighbours. */
const NUMBER_FIELD_CLASS =
  "h-9 w-full rounded-md border border-[var(--color-rule)] bg-white px-2 " +
  "text-sm tabular text-right focus:border-[var(--color-accent)] " +
  "disabled:cursor-not-allowed disabled:bg-[var(--color-sheet-sunken)]";

export function DrillingCoringCard({
  isEditing,
  generalInfo,
  rigs,
  drillingDiameters,
  isDrillingDiametersLoading,
  onChangeValue,
}: DrillingCoringCardProps) {
  const selectedRig = rigs.find((item) => item.id === generalInfo?.rigId);
  const selectedDiameter = drillingDiameters.find(
    (item) => item.id === generalInfo?.diameterId,
  );

  /*
   * Coring depths only mean something when the hole is being cored.
   * They used to stay editable with Coring = No, so a hole could be
   * saved with coring depths it never had (TC-GEN-403).
   */
  const isCoring = generalInfo?.isCoring ?? false;

  return (
    <GeneralInfoCard title="Drilling / Coring Instruction">
      <GeneralInfoRow label="Rig">
        {isEditing ? (
          <AppSelect
            value={generalInfo?.rigId ?? ""}
            placeholder="Select rig"
            options={rigs.map((item) => ({
              id: item.id,
              label: item.name,
            }))}
            onChange={(rigId) => {
              onChangeValue("rigId", rigId);
            }}
          />
        ) : (
          <ReadValue>{selectedRig?.name ?? ""}</ReadValue>
        )}
      </GeneralInfoRow>

      {/*
        Final Depth Instruction used to sit here, as a number box. The
        hole's final depth is acQuire's, not this sheet's: it comes
        from HG_DrillHole's MaxDepth and is shown read-only in the top
        panel beside the coordinates. Typing a second copy here let the
        sheet and the view disagree about how deep the hole is.
      */}

      <GeneralInfoRow label="Diameter" unit="inch">
        {isEditing ? (
          <AppSelect
            value={generalInfo?.diameterId ?? ""}
            loading={isDrillingDiametersLoading}
            placeholder="Select diameter"
            options={drillingDiameters.map((item) => ({
              id: item.id,
              label: item.label,
            }))}
            onChange={(diameterId) => {
              const selectedDiameter = drillingDiameters.find(
                (item) => item.id === diameterId,
              );

              if (!selectedDiameter) return;

              onChangeValue("diameterId", diameterId);
            }}
          />
        ) : (
          <ReadValue>{selectedDiameter?.label ?? ""}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label="Coring">
        {isEditing ? (
          <AppCheckbox
            checked={isCoring}
            onChange={(checked) => {
              onChangeValue("isCoring", checked);

              /*
               * Turning coring off clears the depths with it. They
               * were already disabled in that state, so leaving values
               * behind meant a hole could be saved carrying coring
               * depths it never had (TC-GEN-403) - the same defect the
               * disabling was added to prevent, just by another route.
               */
              if (!checked) {
                onChangeValue("topCoringDepth", undefined);
                onChangeValue("bottomCoringDepth", undefined);
              }
            }}
          />
        ) : (
          <ReadValue>{isCoring ? "Yes" : "No"}</ReadValue>
        )}
      </GeneralInfoRow>

      {isCoring && (
        <>
        <GeneralInfoRow
          label="Top Coring Depth"
          unit="m"
        >
          {isEditing ? (
            <NumericInput
              min={0}
              value={generalInfo?.topCoringDepth ?? null}
              className={NUMBER_FIELD_CLASS}
              onChange={(next) => onChangeValue("topCoringDepth", next ?? undefined)}
            />
          ) : (
            <ReadValue numeric>
              {generalInfo?.topCoringDepth ?? ""}
            </ReadValue>
          )}
        </GeneralInfoRow>
  
        <GeneralInfoRow
          label="Bottom Coring Depth"
          unit="m"
        >
          {isEditing ? (
            <NumericInput
              min={0}
              value={generalInfo?.bottomCoringDepth ?? null}
              className={NUMBER_FIELD_CLASS}
              onChange={(next) => onChangeValue("bottomCoringDepth", next ?? undefined)}
            />
          ) : (
            <ReadValue numeric>
              {generalInfo?.bottomCoringDepth ?? ""}
            </ReadValue>
          )}
        </GeneralInfoRow>
        </>
      )}
    </GeneralInfoCard>
  );
}
