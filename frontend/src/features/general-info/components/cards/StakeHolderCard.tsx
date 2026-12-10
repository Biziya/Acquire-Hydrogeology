import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { AppSelect } from "#shared/form/AppSelect.tsx";
import { GeneralInfoCard } from "../GeneralInfoCard";
import { GeneralInfoRow, ReadValue } from "../GeneralInfoRow";

import type {
  Client,
  Employee,
  SubContractor,
} from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import { employeeName } from "#shared/utils/employeeName.ts";

type StakeHolderCardProps = {
  isEditing: boolean;

  generalInfo: GeneralInfo | null;

  clients: Client[];
  subcontractors: SubContractor[];
  hydrogeologists: Employee[];
  supervisors: Employee[];

  isClientsLoading: boolean;
  clientInvalid: boolean;

  onChangeClient: (clientId: string) => void;
  onChangeSubcontractor: (subcontractorId: string) => void;
  onChangeHydrogeologist: (hydrogeologistId: string) => void;
  onChangeSupervisor: (supervisorId: string) => void;
};

export function StakeHolderCard({
  isEditing,
  generalInfo,

  clients,
  subcontractors,
  hydrogeologists,
  supervisors,

  isClientsLoading,
  clientInvalid,

  onChangeClient,
  onChangeSubcontractor,
  onChangeHydrogeologist,
  onChangeSupervisor,
}: StakeHolderCardProps) {
  const { t } = useTranslation();
  const client = clients.find((x) => x.id === generalInfo?.clientId);

  const subcontractor = subcontractors.find(
    (x) => x.id === generalInfo?.subContractorId,
  );

  const hydrogeologist = hydrogeologists.find(
    (x) => x.id === generalInfo?.hydrogeologistId,
  );

  const supervisor = supervisors.find(
    (x) => x.id === generalInfo?.supervisorId,
  );

  return (
    <GeneralInfoCard title={t("ui.clientPersonnel")}>
      <GeneralInfoRow label={t("ui.client")}>
        {isEditing ? (
          <AppSelect
            value={generalInfo?.clientId ?? ""}
            loading={isClientsLoading}
            invalid={clientInvalid}
            placeholder={t("ui.selectClient")}
            options={clients.map((item) => ({
              id: item.id,
              label: item.name,
            }))}
            onChange={onChangeClient}
          />
        ) : (
          <ReadValue>{client?.name ?? ""}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label={t("ui.drillingSubcontractor")}>
        {isEditing ? (
          <AppSelect
            value={generalInfo?.subContractorId ?? ""}
            loading={isClientsLoading}
            disabled={subcontractors.length === 0}
            placeholder={
              subcontractors.length > 0
                ? "Select subcontractor"
                : "Select client first"
            }
            options={subcontractors.map((item) => ({
              id: item.id,
              label: item.name,
            }))}
            onChange={onChangeSubcontractor}
          />
        ) : (
          <ReadValue>{subcontractor?.name ?? ""}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label={t("sheet.hydrogeologist")}>
        {isEditing ? (
          <AppSelect
            value={generalInfo?.hydrogeologistId ?? ""}
            disabled={hydrogeologists.length === 0}
            placeholder={
              hydrogeologists.length > 0
                ? "Select hydrogeologist"
                : "Select subcontractor first"
            }
            options={hydrogeologists.map((item) => ({
              id: item.id,
              label: employeeName(item),
            }))}
            onChange={onChangeHydrogeologist}
          />
        ) : (
          <ReadValue>{employeeName(hydrogeologist)}</ReadValue>
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label={t("sheet.supervisor")}>
        {isEditing ? (
          <AppSelect
            value={generalInfo?.supervisorId ?? ""}
            loading={isClientsLoading}
            disabled={supervisors.length === 0}
            placeholder={
              supervisors.length > 0
                ? "Select supervisor"
                : "Select subcontractor first"
            }
            options={supervisors.map((item) => ({
              id: item.id,
              label: employeeName(item),
            }))}
            onChange={onChangeSupervisor}
          />
        ) : (
          <ReadValue>{employeeName(supervisor)}</ReadValue>
        )}
      </GeneralInfoRow>
    </GeneralInfoCard>
  );
}
