import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { concreteApronLabel } from "#shared/utils/concreteApron.ts";
import { AppSelect } from "#shared/form/AppSelect.tsx";
import { expectedReducer, reducerReason } from "#shared/utils/casingPurpose.ts";
import { GeneralInfoCard } from "../GeneralInfoCard";
import { GeneralInfoRow, ReadValue } from "../GeneralInfoRow";

import type {
  ThreadType,
  ScreenMaterial,
  ScreenSlot,
} from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import { NumericInput } from "#shared/form/NumericInput.tsx";

type CasingCardProps = {
  isEditing: boolean;

  generalInfo: GeneralInfo | null;

  /*
   * Only id, label and value are used here, and the sizes now come
   * from HG_REF_TubingSize rather than HG_REF_Diameter - which has no
   * unit or type column. Narrowed to what the card actually reads.
   */
  casingDiameters: { id: string; label: string; value: string }[];
  isCasingDiametersLoading: boolean;

  threadTypes: ThreadType[];
  isThreadTypesLoading: boolean;

  screenMaterials: ScreenMaterial[];
  isScreenMaterialsLoading: boolean;

  screenSlots: ScreenSlot[];
  isScreenSlotsLoading: boolean;
  invalidFields: ReadonlySet<keyof GeneralInfo>;
  /**
   * The hole's purpose, from acQuire's SubPurpose column.
   *
   * A producer steps and so has a reducer; an injector is one diameter
   * all the way down. Used to pre-answer the reducer on a sheet nobody
   * has filled in yet, and to say why.
   */
  holeSubPurpose?: string | null;

  onChangeValue: (
    rowId: keyof GeneralInfo,
    value: string | number | boolean | undefined,
  ) => void;
};

/** Matches AppInput, with a red border for invalid numeric values. */
const NUMBER_FIELD_CLASS =
  "h-9 w-full rounded-md border border-[var(--color-rule)] bg-white px-2 " +
  "text-sm tabular text-right focus:border-[var(--color-accent)] " +
  "aria-[invalid=true]:border-[var(--color-danger)] " +
  "aria-[invalid=true]:focus:border-[var(--color-danger)] " +
  "disabled:cursor-not-allowed disabled:bg-[var(--color-sheet-sunken)]";

export function CasingCard({
  isEditing,
  invalidFields,
  generalInfo,
  casingDiameters,
  isCasingDiametersLoading,
  threadTypes,
  isThreadTypesLoading,
  screenMaterials,
  isScreenMaterialsLoading,
  screenSlots,
  isScreenSlotsLoading,
  holeSubPurpose,
  onChangeValue,
}: CasingCardProps) {
  const { t, locale } = useTranslation();
  const upperCasing = generalInfo?.nominalDiameterUpperCasing?.toString() ?? "";
  const lowerCasing = generalInfo?.nominalDiameterLowerCasing?.toString() ?? "";
  const reducer = generalInfo?.isCrossoverReducer ? "Yes" : "No";

  /*
   * A string only has two diameters if something steps it. Without a
   * reducer - an injector, typically - it is the same pipe all the way
   * down, and asking for a lower casing invited two different answers
   * to one question. The field mirrors the upper casing and is closed
   * for editing until a reducer is added.
   */
  /*
   * On a sheet where nobody has answered yet, the hole's purpose
   * answers for them: a producer steps, an injector does not. Only the
   * default is taken from it - once a value is stored, that value
   * stands, and a disagreement is reported rather than overwritten.
   */
  const impliedReducer = expectedReducer(holeSubPurpose);

  const hasReducer = generalInfo?.isCrossoverReducer ?? impliedReducer ?? false;

  const purposeNote = reducerReason(holeSubPurpose);

  const effectiveLowerCasing = hasReducer
    ? lowerCasing
    : (generalInfo?.nominalDiameterUpperCasing?.toString() ?? "");
  const centraliser = generalInfo?.numberOfCentraliser?.toString() ?? "";
  const selectedUpperCasingId =
    casingDiameters.find((item) => item.value === upperCasing)?.id ?? "";

  const selectedLowerCasingId =
    casingDiameters.find((item) => item.value === lowerCasing)?.id ?? "";

  const selectedThreadTypeId = generalInfo?.threadType ?? "";

  const selectedScreenSlotId =
    screenSlots.find(
      (item) => item.name === generalInfo?.screenSlot?.toString(),
    )?.id ?? "";

  return (
    <GeneralInfoCard title={t("ui.casingScreenInformation")}>
      <GeneralInfoRow label={t("ui.nominalDiameterUpperCasing")} unit="mm">
        {isEditing ? (
          <AppSelect
            value={selectedUpperCasingId}
            loading={isCasingDiametersLoading}
            placeholder={t("ui.selectUpperCasing")}
            options={casingDiameters.map((item) => ({
              id: item.id,
              label: item.label,
            }))}
            onChange={(diameterId) => {
              const selectedDiameter = casingDiameters.find(
                (item) => item.id === diameterId,
              );

              if (!selectedDiameter) return;

              onChangeValue(
                "nominalDiameterUpperCasing",
                selectedDiameter.value,
              );

              /*
               * With no reducer the two are one diameter, so the lower
               * follows the upper rather than being left behind at an
               * older value the sheet no longer shows.
               */
              if (!hasReducer) {
                onChangeValue(
                  "nominalDiameterLowerCasing",
                  selectedDiameter.value,
                );
              }
            }}
          />
        ) : (
          <ReadValue>{upperCasing}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow
        label={t("ui.reducerCrossover")}
        hint={isEditing ? (purposeNote ?? undefined) : undefined}
      >
        {isEditing ? (
          <AppSelect
            value={hasReducer ? "Yes" : "No"}
            placeholder={t("ui.selectReducer")}
            options={[
              {
                id: "Yes",
                label: "Yes",
              },
              {
                id: "No",
                label: "No",
              },
            ]}
            onChange={(value) => {
              const next = value === "Yes";

              onChangeValue("isCrossoverReducer", next);

              /*
               * Without a reducer the lower casing is the upper one.
               * Leaving the old value behind would keep a stepped
               * string in the record that the sheet no longer shows -
               * and the annulus volumes read it.
               */
              if (!next) {
                onChangeValue(
                  "nominalDiameterLowerCasing",
                  generalInfo?.nominalDiameterUpperCasing,
                );
              }
            }}
          />
        ) : (
          <ReadValue>{reducer}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label={concreteApronLabel(locale)}>
        {isEditing ? (
          <AppSelect
            value={generalInfo?.isConcreteApron ? "Yes" : "No"}
            options={[
              { id: "Yes", label: "Yes" },
              { id: "No", label: "No" },
            ]}
            onChange={(value) => onChangeValue("isConcreteApron", value === "Yes")}
          />
        ) : (
          <ReadValue>{generalInfo?.isConcreteApron ? "Yes" : "No"}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow
        label={t("ui.nominalDiameterLowerCasing")}
        unit="mm"
        muted={!hasReducer}
        hint={
          isEditing && !hasReducer
            ? "Same as the upper casing. Add a reducer to step the string."
            : undefined
        }
      >
        {isEditing ? (
          <AppSelect
            value={hasReducer ? selectedLowerCasingId : ""}
            disabled={!hasReducer}
            loading={isCasingDiametersLoading}
            placeholder={
              hasReducer ? "Select lower casing" : effectiveLowerCasing || "-"
            }
            options={casingDiameters.map((item) => ({
              id: item.id,
              label: item.label,
            }))}
            onChange={(diameterId) => {
              const selectedDiameter = casingDiameters.find(
                (item) => item.id === diameterId,
              );

              if (!selectedDiameter) return;

              onChangeValue(
                "nominalDiameterLowerCasing",
                selectedDiameter.value,
              );
            }}
          />
        ) : (
          <ReadValue>{effectiveLowerCasing}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label={t("ui.numberOfCentraliser")}>
        {isEditing ? (
          <NumericInput
            min={0}
            integerOnly
            value={generalInfo?.numberOfCentraliser ?? null}
            className={NUMBER_FIELD_CLASS}
            aria-invalid={invalidFields.has("numberOfCentraliser") || undefined}
            onChange={(next) =>
              onChangeValue("numberOfCentraliser", next ?? undefined)
            }
          />
        ) : (
          <ReadValue>{centraliser}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label={t("sheet.threadType")}>
        {isEditing ? (
          <AppSelect
            value={selectedThreadTypeId}
            loading={isThreadTypesLoading}
            placeholder={t("ui.selectThreadType")}
            options={threadTypes.map((item) => ({
              id: item.id,
              label: item.name,
            }))}
            onChange={(threadTypeId) => {
              onChangeValue("threadType", threadTypeId);
            }}
          />
        ) : (
          <ReadValue>
            {threadTypes.find((item) => item.id === generalInfo?.threadType)
              ?.name ?? ""}
          </ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label={t("ui.screenMaterial")}>
        {isEditing ? (
          <AppSelect
            value={generalInfo?.screenMaterialId ?? ""}
            loading={isScreenMaterialsLoading}
            placeholder={t("ui.selectScreenMaterial")}
            options={screenMaterials.map((item) => ({
              id: item.id,
              label: item.name,
            }))}
            onChange={(materialId) => {
              const selectedMaterial = screenMaterials.find(
                (item) => item.id === materialId,
              );

              if (!selectedMaterial) return;

              onChangeValue("screenMaterialId", materialId);
            }}
          />
        ) : (
          <ReadValue>
            {screenMaterials.find((x) => x.id === generalInfo?.screenMaterialId)
              ?.name ?? ""}
          </ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label={t("ui.screenSlot")} unit="mm">
        {isEditing ? (
          <AppSelect
            value={selectedScreenSlotId}
            loading={isScreenSlotsLoading}
            placeholder={t("ui.selectScreenSlot")}
            options={screenSlots.map((item) => ({
              id: item.id,
              label: item.name,
            }))}
            onChange={(slotId) => {
              const selectedSlot = screenSlots.find(
                (item) => item.id === slotId,
              );

              if (!selectedSlot) return;

              onChangeValue("screenSlot", selectedSlot.name);
            }}
          />
        ) : (
          <ReadValue>{generalInfo?.screenSlot ?? ""}</ReadValue>
        )}
      </GeneralInfoRow>
    </GeneralInfoCard>
  );
}
