import { AppCheckbox } from "#shared/form/AppCheckbox.tsx";
import { AppSelect } from "#shared/form/AppSelect.tsx";
import { GeneralInfoCard } from "../GeneralInfoCard";
import { GeneralInfoRow, ReadValue } from "../GeneralInfoRow";

import type { Diameter } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import { NumericInput } from "#shared/form/NumericInput.tsx";

type ReamingCardProps = {
  isEditing: boolean;

  generalInfo: GeneralInfo | null;

  reamingDiameters: Diameter[];
  isReamingDiametersLoading: boolean;

  onChangeValue: (
    rowId: keyof GeneralInfo,
    value: string | number | boolean | undefined,
  ) => void;
  invalidFields?: ReadonlySet<keyof GeneralInfo>;
};

/** Matches AppInput, so the numeric fields look like their neighbours. */
const NUMBER_FIELD_CLASS =
  "h-9 w-full rounded-md border border-[var(--color-rule)] bg-white px-2 " +
  "text-sm tabular text-right focus:border-[var(--color-accent)] " +
  "disabled:cursor-not-allowed disabled:bg-[var(--color-sheet-sunken)]";

export function ReamingCard({
  isEditing,
  generalInfo,
  reamingDiameters,
  isReamingDiametersLoading,
  onChangeValue,
}: ReamingCardProps) {
  /*
   * Not every hole is reamed, and the sheet had no way to say so: a
   * blank depth read the same as "nobody has filled this in yet". The
   * flag mirrors Coring, and gates the two fields below it the same
   * way the coring depths are gated.
   */
  const isReaming = generalInfo?.isReaming ?? false;

  return (
    <GeneralInfoCard title="Reaming Instruction">
      <GeneralInfoRow label="Reaming">
        {isEditing ? (
          <AppCheckbox
            checked={isReaming}
            onChange={(checked) => {
              onChangeValue("isReaming", checked);

              // Same reasoning as the coring depths: a disabled field
              // must not keep a value the record then claims as fact.
              if (!checked) {
                onChangeValue("reamingDepthInstruction", undefined);
                onChangeValue("reamingDiameterId", undefined);
              }
            }}
          />
        ) : (
          <ReadValue>{isReaming ? "Yes" : "No"}</ReadValue>
        )}
      </GeneralInfoRow>

      {isReaming && (
        <>
        <GeneralInfoRow
          label="Reaming Depth Instruction"
          unit="m"
        >
          {isEditing ? (
            <NumericInput
              min={0}
              value={generalInfo?.reamingDepthInstruction ?? null}
              className={NUMBER_FIELD_CLASS}
              onChange={(next) =>
                onChangeValue("reamingDepthInstruction", next ?? undefined)
              }
            />
          ) : (
            <ReadValue numeric>
              {generalInfo?.reamingDepthInstruction ?? ""}
            </ReadValue>
          )}
        </GeneralInfoRow>
  
        <GeneralInfoRow label="Reaming Diameter" unit="inch">
          {isEditing ? (
            <AppSelect
              value={generalInfo?.reamingDiameterId ?? ""}
              loading={isReamingDiametersLoading}
              placeholder="Select reaming diameter"
              options={reamingDiameters.map((item) => ({
                id: item.id,
                label: item.label,
              }))}
              onChange={(reamingDiameterId) => {
                onChangeValue("reamingDiameterId", reamingDiameterId);
              }}
            />
          ) : (
            <ReadValue>
              {reamingDiameters.find(
                (item) => item.id === generalInfo?.reamingDiameterId,
              )?.label ?? ""}
            </ReadValue>
          )}
        </GeneralInfoRow>
        </>
      )}
    </GeneralInfoCard>
  );
}
