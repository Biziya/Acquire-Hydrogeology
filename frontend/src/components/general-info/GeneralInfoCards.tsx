import type { GeneralInfo } from "../../types/generalInfo.types";
import type {
  Client,
  Employee,
  SubContractor,
  ThreadType,
  ScreenMaterial,
  ScreenSlot,
  ClayPlugType,
  GravelSize,
  Supplier,
  DrillingDiameter,
  Rig,
} from "#shared/types/common.types.ts";
import { StakeHolderCard } from "./cards/StakeHolderCard";
import { DrillingCoringCard } from "./cards/DrillingCoringCard";
import { ReamingCard } from "./cards/ReamingCard";
import { CasingCard } from "./cards/CasingCard";
import { GeneralInfoEditingContext } from "./GeneralInfoEditingContext";
import { MaterialsCard } from "./cards/MaterialsCard";
import { SuppliersCard } from "./cards/SuppliersCard";
import { containsValue } from "#features/reference-tables/referenceColumnOptions.ts";
import { casingDiameterOptions } from "../../utils/casingDiameterOptions.ts";
import { drillingDiameterOptions } from "../../utils/drillingDiameterOptions.ts";

type GeneralInfoCardsProps = {
  generalInfo: GeneralInfo | null;

  /** The applied hole's purpose, which implies the casing's shape. */
  holeSubPurpose?: string | null;

  isEditing: boolean;

  invalidFields: ReadonlySet<keyof GeneralInfo>;

  clients: Client[];
  subcontractors: SubContractor[];
  employees: Employee[];

  rigs: Rig[];

  /** HG_DrillingDiameter, which the General Info foreign keys point at. */
  drillingDiameters?: DrillingDiameter[];

  /** HG_REF_TubingSize, which now supplies the casing sizes. */
  tubingSizes?: { id?: string | null; nominalDn?: number | null }[];

  threadTypes: ThreadType[];
  screenMaterials: ScreenMaterial[];
  screenSlots: ScreenSlot[];

  clayPlugTypes: ClayPlugType[];
  gravelSizes: GravelSize[];

  suppliers: Supplier[];

  isClientsLoading: boolean;
  isDiametersLoading: boolean;
  isThreadTypesLoading: boolean;
  isScreenMaterialsLoading: boolean;
  isScreenSlotsLoading: boolean;
  isClayPlugTypesLoading: boolean;
  isGravelSizesLoading: boolean;
  isSuppliersLoading: boolean;

  updateField: (
    field: keyof GeneralInfo,
    value: string | number | boolean | undefined,
  ) => void;
};
export function GeneralInfoCards({
  isEditing,
  invalidFields,
  holeSubPurpose,
  generalInfo,
  clients,
  subcontractors,
  employees,
  rigs,
  drillingDiameters = [],
  tubingSizes = [],
  threadTypes,
  screenMaterials,
  screenSlots,
  clayPlugTypes,
  gravelSizes,
  suppliers,
  isDiametersLoading,
  isThreadTypesLoading,
  isScreenMaterialsLoading,
  isScreenSlotsLoading,
  isClayPlugTypesLoading,
  isGravelSizesLoading,
  isSuppliersLoading,

  isClientsLoading,

  updateField,
}: GeneralInfoCardsProps) {
  /*
   * The API returns positions in their display casing, e.g.
   * "Hydrogeologist", and an employee may hold more than one role -
   * "Hydrogeologist, Supervisor" for somebody who is both on a
   * project. containsValue matches one role out of that list, whole
   * and case-insensitively.
   *
   * This used to compare the whole cell for equality, so anyone with
   * two roles matched neither and disappeared from both dropdowns
   * below. A substring search would be worse the other way: it would
   * put a "Deputy Supervisor" among the supervisors.
   */
  const hydrogeologists = employees.filter((x) =>
    containsValue(x.position, "hydrogeologist"),
  );

  const supervisors = employees.filter((x) =>
    containsValue(x.position, "supervisor"),
  );

  return (
    /*
     * The editing flag reaches every row through context so the
     * mandatory markers appear without each card having to pass it
     * down to forty-odd GeneralInfoRow calls.
     */
    <GeneralInfoEditingContext.Provider value={isEditing}>
      {/*
       * grid-cols-3 was fixed at every width, so on a 1366x768 laptop the
       * three columns squeezed the label column until it wrapped mid-word
       * (TC-GEN-701). Columns are earned by available width now.
       */}
      <div className="grid grid-cols-1 items-start gap-3 pb-8 lg:grid-cols-2 2xl:grid-cols-3">
        <StakeHolderCard
          isEditing={isEditing}
          generalInfo={generalInfo}
          clients={clients}
          subcontractors={subcontractors}
          hydrogeologists={hydrogeologists}
          supervisors={supervisors}
          isClientsLoading={isClientsLoading}
          clientInvalid={invalidFields.has("clientId")}
          onChangeClient={(clientId) => updateField("clientId", clientId)}
          onChangeSubcontractor={(subContractorId) =>
            updateField("subContractorId", subContractorId)
          }
          onChangeHydrogeologist={(hydrogeologistId) =>
            updateField("hydrogeologistId", hydrogeologistId)
          }
          onChangeSupervisor={(supervisorId) =>
            updateField("supervisorId", supervisorId)
          }
        />

        <DrillingCoringCard
          isEditing={isEditing}
          generalInfo={generalInfo}
          /*
           * From HG_DrillingDiameter, filtered on its Usage column.
           * HG_REF_Diameter's `drilling` rows were read here before,
           * and they carry no usage - so this list and the reaming one
           * were identical.
           */
          drillingDiameters={drillingDiameterOptions(
            drillingDiameters,
            "drilling",
          )}
          rigs={rigs}
          isDrillingDiametersLoading={isDiametersLoading}
          rigInvalid={invalidFields.has("rigId")}
          invalidFields={invalidFields}
          diameterInvalid={invalidFields.has("diameterId")}
          onChangeValue={updateField}
        />

        <ReamingCard
          isEditing={isEditing}
          generalInfo={generalInfo}
          reamingDiameters={drillingDiameterOptions(
            drillingDiameters,
            "reaming",
          )}
          isReamingDiametersLoading={isDiametersLoading}
          invalidFields={invalidFields}
          onChangeValue={updateField}
        />

        <CasingCard
          isEditing={isEditing}
          holeSubPurpose={holeSubPurpose}
          generalInfo={generalInfo}
          /*
           * From HG_REF_TubingSize, not HG_REF_Diameter's `casing`
           * rows. That table held only DN 100 and DN 125, while the
           * tubing sheet already read five sizes from the size table -
           * so three sizes a hole could be cased with could not be
           * picked here at all. The size table is also the one the
           * Reference Tables page can edit.
           */
          casingDiameters={casingDiameterOptions(
            tubingSizes,
            generalInfo?.nominalDiameterUpperCasing ??
              generalInfo?.nominalDiameterLowerCasing ??
              null,
          )}
          isCasingDiametersLoading={isDiametersLoading}
          threadTypes={threadTypes}
          isThreadTypesLoading={isThreadTypesLoading}
          screenMaterials={screenMaterials}
          isScreenMaterialsLoading={isScreenMaterialsLoading}
          screenSlots={screenSlots}
          isScreenSlotsLoading={isScreenSlotsLoading}
          invalidFields={invalidFields}
          onChangeValue={updateField}
        />

        <MaterialsCard
          isEditing={isEditing}
          generalInfo={generalInfo}
          clayPlugTypes={clayPlugTypes}
          isClayPlugTypesLoading={isClayPlugTypesLoading}
          gravelSizes={gravelSizes}
          isGravelSizesLoading={isGravelSizesLoading}
          onChangeValue={updateField}
        />

        <SuppliersCard
          holeSubPurpose={holeSubPurpose}
          isEditing={isEditing}
          generalInfo={generalInfo}
          suppliers={suppliers}
          isSuppliersLoading={isSuppliersLoading}
          onChangeValue={updateField}
        />
      </div>
    </GeneralInfoEditingContext.Provider>
  );
}
