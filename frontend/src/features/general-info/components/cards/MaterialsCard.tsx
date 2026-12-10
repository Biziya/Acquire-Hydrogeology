import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { AppSelect } from "#shared/form/AppSelect.tsx";
import { GeneralInfoCard } from "../GeneralInfoCard";
import { GeneralInfoRow, ReadValue } from "../GeneralInfoRow";

import type { ClayPlugType, GravelSize } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";

type MaterialsCardProps = {
  isEditing: boolean;
  generalInfo: GeneralInfo | null;

  clayPlugTypes: ClayPlugType[];
  isClayPlugTypesLoading: boolean;

  gravelSizes: GravelSize[];
  isGravelSizesLoading: boolean;

  onChangeValue: (rowId: keyof GeneralInfo, value: string) => void;
};

export function MaterialsCard({
  isEditing,
  generalInfo,
  clayPlugTypes,
  isClayPlugTypesLoading,
  gravelSizes,
  isGravelSizesLoading,
  onChangeValue,
}: MaterialsCardProps) {
  const { t } = useTranslation();
  const selectedClayPlugTypeId =
    clayPlugTypes.find((item) => item.name === generalInfo?.clayPlugType)?.id ??
    "";

  const selectedGravelSize = gravelSizes.find(
    (item) => item.id === generalInfo?.gravelSizeId,
  );

  return (
    <GeneralInfoCard title={t("ui.materials")}>
      <GeneralInfoRow label={t("ui.clayPlugType")}>
        {isEditing ? (
          <AppSelect
            value={selectedClayPlugTypeId}
            loading={isClayPlugTypesLoading}
            placeholder={t("ui.selectClayPlugType")}
            options={clayPlugTypes.map((item) => ({
              id: item.id,
              label: item.name,
            }))}
            onChange={(clayPlugTypeId) => {
              const selectedClayPlugType = clayPlugTypes.find(
                (item) => item.id === clayPlugTypeId,
              );

              if (!selectedClayPlugType) return;

              onChangeValue("clayPlugType", selectedClayPlugType.name);
            }}
          />
        ) : (
          <ReadValue>{generalInfo?.clayPlugType ?? ""}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label={t("ui.gravelSize")} unit="mm">
        {isEditing ? (
          <AppSelect
            value={generalInfo?.gravelSizeId ?? ""}
            loading={isGravelSizesLoading}
            placeholder={t("ui.selectGravelSize")}
            options={gravelSizes.map((item) => ({
              id: item.id,
              label: item.name,
            }))}
            onChange={(gravelSizeId) => {
              onChangeValue("gravelSizeId", gravelSizeId);
            }}
          />
        ) : (
          <ReadValue>{selectedGravelSize?.name ?? ""}</ReadValue>
        )}
      </GeneralInfoRow>
    </GeneralInfoCard>
  );
}
