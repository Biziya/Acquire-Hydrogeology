import { useTranslation } from "../../../i18n/useTranslation";
import { AppInput } from "../../form/AppInput";
import { AppSelect } from "../../form/AppSelect";
import { GeneralInfoCard } from "../GeneralInfoCard";
import { GeneralInfoRow, ReadValue } from "../GeneralInfoRow";

import type { CoordinateSystem } from "../../../types/common.types";

type CoordinateCardProps = {
  isEditing: boolean;

  date: string;
  coordinateSystem: string;
  x: string;
  y: string;
  z: string;

  coordinateSystems: CoordinateSystem[];
  isCoordinateSystemsLoading: boolean;

  onChangeValue: (rowId: string, value: string) => void;
};

export function CoordinateCard({
  isEditing,
  date,
  coordinateSystem,
  x,
  y,
  z,
  coordinateSystems,
  isCoordinateSystemsLoading,
  onChangeValue,
}: CoordinateCardProps) {
  const { t } = useTranslation();
  const selectedCoordinateSystemId =
    coordinateSystems.find((item) => item.name === coordinateSystem)?.id ?? "";

  return (
    <GeneralInfoCard title={t("ui.coordinates")}>
      <GeneralInfoRow label={t("sheet.date")}>
        {isEditing ? (
          <AppInput
            type="date"
            value={date}
            onChange={(value) => onChangeValue("date", value)}
          />
        ) : (
          <ReadValue>{date}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label={t("ui.coordinateSystem")}>
        {isEditing ? (
          <AppSelect
            value={selectedCoordinateSystemId}
            loading={isCoordinateSystemsLoading}
            placeholder={t("ui.selectCoordinateSystem")}
            options={coordinateSystems.map((item) => ({
              id: item.id,
              label: item.name,
            }))}
            onChange={(coordinateSystemId) => {
              const selectedCoordinateSystem = coordinateSystems.find(
                (item) => item.id === coordinateSystemId,
              );

              if (!selectedCoordinateSystem) return;

              onChangeValue("coordinateSystem", selectedCoordinateSystem.name);
            }}
          />
        ) : (
          <ReadValue>{coordinateSystem}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label="X" unit="m">
        {isEditing ? (
          <AppInput value={x} onChange={(value) => onChangeValue("x", value)} />
        ) : (
          <ReadValue>{x}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label="Y" unit="m">
        {isEditing ? (
          <AppInput value={y} onChange={(value) => onChangeValue("y", value)} />
        ) : (
          <ReadValue>{y}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label="Z" unit="m">
        {isEditing ? (
          <AppInput value={z} onChange={(value) => onChangeValue("z", value)} />
        ) : (
          <ReadValue>{z}</ReadValue>
        )}
      </GeneralInfoRow>
    </GeneralInfoCard>
  );
}
