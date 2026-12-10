// The General_Info sheet, resolved to a GeneralInfo record.

import type { ParsedMasterfile } from "../masterfileTypes.ts";

import type { Drillhole, Project } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";

import type { IssueLog } from "./issueLog.ts";
import { nameOf, normaliseName } from "./matching.ts";
import type { MasterfileReference } from "./types.ts";

/** Builds the General Info record, looking every named value up. */
export function resolveGeneralInfo(
  log: IssueLog,
  reference: MasterfileReference,
  source: ParsedMasterfile["generalInfo"],
  project: Project | null,
  hole: Drillhole | null,
  drillHoleId: string,
): GeneralInfo | null {
  const generalInfo: GeneralInfo | null =
    source && hole && project
      ? {
          id: "",
          projectId: project.projectId,
          drillHoleId,

          clientId: log.lookup(reference.clients, source.client, {
            sheet: "General_Info",
            field: "Client",
            key: "generalInfo.client",
          }),
          subContractorId: log.lookup(
            reference.subContractors,
            source.subcontractor,
            {
              sheet: "General_Info",
              field: "Drilling subcontractor",
              key: "generalInfo.drilling-subcontractor",
            },
          ),
          hydrogeologistId: log.lookup(
            reference.employees,
            source.hydrogeologist,
            {
              sheet: "General_Info",
              field: "Hydrogeologist",
              key: "generalInfo.hydrogeologist",
            },
          ),
          supervisorId: log.lookup(reference.employees, source.supervisor, {
            sheet: "General_Info",
            field: "Supervisor",
            key: "generalInfo.supervisor",
          }),
          rigId: log.lookup(reference.rigs, source.rig, {
            sheet: "General_Info",
            field: "Rig",
            key: "generalInfo.rig",
          }),

          finalDepthInstruction: source.finalDepthInstruction ?? undefined,

          diameterId: resolveDiameter(
            log,
            reference,
            source.diameter === null ? null : String(source.diameter),
            "Diameter",
          ),

          isCoring: source.isCoring ?? undefined,
          topCoringDepth: source.topCoringDepth ?? undefined,
          bottomCoringDepth: source.bottomCoringDepth ?? undefined,

          /*
           * The masterfile has no reaming flag; it writes "No Reaming"
           * in the diameter cell instead. A hole is taken as reamed
           * when it names a diameter that is not that, or gives a
           * depth.
           */
          isReaming:
            (source.reamingDiameter !== null &&
              !normaliseName(source.reamingDiameter).startsWith("no ")) ||
            (source.reamingDepthInstruction ?? 0) > 0,

          reamingDepthInstruction: source.reamingDepthInstruction ?? undefined,
          reamingDiameterId: resolveDiameter(
            log,
            reference,
            source.reamingDiameter,
            "Reaming Diameter",
          ),

          nominalDiameterUpperCasing:
            source.nominalDiameterUpperCasing ?? undefined,
          isCrossoverReducer: source.isCrossoverReducer ?? undefined,
          nominalDiameterLowerCasing:
            source.nominalDiameterLowerCasing ?? undefined,

          numberOfCentraliser: source.centralizerCount ?? undefined,

          threadType: log.lookup(reference.threadTypes, source.threadType, {
            sheet: "General_Info",
            field: "Thread type",
            key: "generalInfo.thread-type",
          }),

          screenMaterialId: log.lookup(
            reference.screenMaterials,
            source.screenMaterial,
            {
              sheet: "General_Info",
              field: "Screen Material",
              key: "generalInfo.screen-material",
            },
          ),
          screenSlot: source.screenSlot ?? undefined,

          /*
           * ClayPlugType stores the product NAME, not an id - the
           * Materials card writes `selectedClayPlugType.name`. Writing
           * an id here left the dropdown blank on every imported hole,
           * because nothing in the list matched it.
           */
          clayPlugType: nameOf(
            reference.clayPlugTypes,
            log.lookup(reference.clayPlugTypes, source.clayPlugType, {
              sheet: "General_Info",
              field: "Clay plug type",
              key: "generalInfo.clay-plug-type",
            }),
          ),
          gravelSizeId: log.lookup(reference.gravelSizes, source.gravelSize, {
            sheet: "General_Info",
            field: "Gravel Size",
            key: "generalInfo.gravel-size",
          }),

          upperCasingSupplierId: log.lookup(
            reference.suppliers,
            source.supplierUpperCasing,
            {
              sheet: "General_Info",
              field: "Supplier Upper Casing",
              key: "generalInfo.supplier-upper-casing",
            },
          ),
          crossoverSupplierId: log.lookup(
            reference.suppliers,
            source.supplierCrossover,
            {
              sheet: "General_Info",
              field: "Supplier Crossover",
              key: "generalInfo.supplier-crossover",
            },
          ),
          lowerCasingSupplierId: log.lookup(
            reference.suppliers,
            source.supplierLowerCasing,
            {
              sheet: "General_Info",
              field: "Supplier Lower Casing",
              key: "generalInfo.supplier-lower-casing",
            },
          ),
          centraliserSupplierId: log.lookup(
            reference.suppliers,
            source.supplierCentraliser,
            {
              sheet: "General_Info",
              field: "Supplier Centraliser",
              key: "generalInfo.supplier-centraliser",
            },
          ),
          screenSupplierId: log.lookup(
            reference.suppliers,
            source.supplierScreen,
            {
              sheet: "General_Info",
              field: "Supplier Screen",
              key: "generalInfo.supplier-screen",
            },
          ),
          claySupplierId: log.lookup(reference.suppliers, source.supplierClay, {
            sheet: "General_Info",
            field: "Supplier Clay",
            key: "generalInfo.supplier-clay",
          }),
          gravelSupplierId: log.lookup(
            reference.suppliers,
            source.supplierGravel,
            {
              sheet: "General_Info",
              field: "Supplier Gravel",
              key: "generalInfo.supplier-gravel",
            },
          ),
          cemenetSupplierId: log.lookup(
            reference.suppliers,
            source.supplierCement,
            {
              sheet: "General_Info",
              field: "Supplier Cement",
              key: "generalInfo.supplier-cement",
            },
          ),
          gelCementSupplierId: log.lookup(
            reference.suppliers,
            source.supplierGelCement,
            {
              sheet: "General_Info",
              field: "Supplier Gel Cement",
              key: "generalInfo.supplier-gel-cement",
            },
          ),
        }
      : null;

  return generalInfo;
}

/** Diameters are matched on their value, not a name. */
function resolveDiameter(
  log: IssueLog,
  reference: MasterfileReference,
  value: string | null,
  field: string,
): string | undefined {
  if (!value) return undefined;

  // "No Reaming" is the sheet's way of saying there was none.
  if (normaliseName(value).startsWith("no ")) return undefined;

  const rows = reference.diameters.map((item) => ({
    id: item.id,
    name: item.value,
  }));

  return log.lookup(rows, value, {
    sheet: "General_Info",
    field,
    key: `generalInfo.${normaliseName(field).replace(/ /g, "-")}`,
  });
}
