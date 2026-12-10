import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { RefObject } from "react";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";
import type {
  Project,
  Drillhole,
  Client,
  SubContractor,
  Employee,
  Rig,
  Diameter,
  ThreadType,
  ScreenMaterial,
  ScreenSlot,
  ClayPlugType,
  GravelSize,
  //Supplier,
} from "#shared/types/common.types.ts";
import { employeeNameById } from "#shared/utils/employeeName.ts";

type GeneralInfoPrintViewProps = {
  printRef: RefObject<HTMLDivElement | null>;

  generalInfo: GeneralInfo | null;

  project?: Project;
  hole?: Drillhole;

  clients: Client[];
  subcontractors: SubContractor[];
  employees: Employee[];

  rigs: Rig[];
  diameters: Diameter[];

  threadTypes: ThreadType[];
  screenMaterials: ScreenMaterial[];
  screenSlots: ScreenSlot[];

  clayPlugTypes: ClayPlugType[];
  gravelSizes: GravelSize[];

  //suppliers: Supplier[];
};

function PrintRow({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div className="grid grid-cols-[190px_120px_50px] border-b border-black">
      <div className="border-r border-black px-1 py-[2px] font-bold">
        {label}
      </div>

      <div className="border-r border-black px-1 py-[2px] text-right">
        {value}
      </div>

      <div className="px-1 py-[2px]">{unit ?? ""}</div>
    </div>
  );
}

export function GeneralInfoPrintView({
  printRef,
  generalInfo,
  project,
  hole,

  clients,
  subcontractors,
  employees,

  rigs,

  threadTypes,
  screenMaterials,

  gravelSizes,

  //suppliers,
}: GeneralInfoPrintViewProps) {
  const { t } = useTranslation();
  const client =
    clients.find((x) => x.id === generalInfo?.clientId)?.name ?? "";

  const subcontractor =
    subcontractors.find((x) => x.id === generalInfo?.subContractorId)?.name ??
    "";

  const hydrogeologist =
    employeeNameById(employees, generalInfo?.hydrogeologistId);

  const supervisor =
    employeeNameById(employees, generalInfo?.supervisorId);

  const rig = rigs.find((x) => x.id === generalInfo?.rigId)?.name ?? "";

  const threadType =
    threadTypes.find((x) => x.id === generalInfo?.threadType)?.name ?? "";

  const screenMaterial =
    screenMaterials.find((x) => x.id === generalInfo?.screenMaterialId)?.name ??
    "";

  const gravelSize =
    gravelSizes.find((x) => x.id === generalInfo?.gravelSizeId)?.name ?? "";

  return (
    <div ref={printRef} className="bg-white p-4 text-black">
      <div className="w-[360px] border-2 border-black text-[12px] leading-tight">
        <PrintRow label={t("ui.projectID")} value={project?.projectId ?? ""} />

        <PrintRow label={t("ui.holeID")} value={hole?.holeId ?? ""} />

        <PrintRow label={t("ui.client")} value={client} />

        <PrintRow label={t("sheet.subcontractor")} value={subcontractor} />

        <PrintRow label={t("sheet.hydrogeologist")} value={hydrogeologist} />

        <PrintRow label={t("sheet.supervisor")} value={supervisor} />

        <PrintRow label={t("sheet.rig")} value={rig} />

        <PrintRow
          label={t("generalInfo.finalDrilledDepth")}
          value={hole?.maxDepth?.toString() ?? ""}
          unit="m"
        />

        <PrintRow
          label={t("generalInfo.drillingRequestedDepth")}
          value={generalInfo?.finalDepthInstruction?.toString() ?? ""}
          unit="m"
        />

        <PrintRow label={t("ui.threadType")} value={threadType} />

        <PrintRow label={t("ui.screenMaterial")} value={screenMaterial} />

        <PrintRow label={t("ui.gravelSize")} value={gravelSize} />
      </div>
    </div>
  );
}
