import type { CasingCaseType, CasingEquipment, ScreenMaterial, Supplier } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "../types/generalInfo.types.ts";
import type { TubingInterval } from "../types/tubingInstruction.types.ts";

export type ComponentStockRow = {
  key: string;
  component: string;
  supplier: string | null;
  diameterMm: number | null;
  jointLengthM: number | null;
  quantity: number;
  totalLengthM: number | null;
  screenType: string | null;
};

const COMPONENT_NAMES: Record<CasingCaseType, string> = {
  None: "Unknown equipment",
  UpperCasing: "Upper casing",
  LowerCasing: "Lower casing",
  Screen: "Screen",
  Crossover: "Crossover",
  Centraliser: "Centraliser",
  BottomCap: "Bottom cap",
  HeadCap: "Head cap",
};

function supplierIdFor(type: CasingCaseType, info: GeneralInfo | null): string | undefined {
  switch (type) {
    case "UpperCasing": return info?.upperCasingSupplierId;
    case "LowerCasing": return info?.lowerCasingSupplierId;
    case "Screen": return info?.screenSupplierId;
    case "Crossover": return info?.crossoverSupplierId;
    case "Centraliser": return info?.centraliserSupplierId;
    case "BottomCap": return info?.bottomCapSupplierId;
    case "HeadCap": return info?.headCapSupplierId;
    default: return undefined;
  }
}

/** A read-only stock breakdown of the currently edited tubing intervals. */
export function tubingComponentSummary(
  intervals: readonly TubingInterval[],
  equipments: readonly CasingEquipment[],
  info: GeneralInfo | null,
  suppliers: readonly Supplier[],
  screenMaterials: readonly ScreenMaterial[],
): { rows: ComponentStockRow[]; centralizersMarked: number; unknownRows: number } {
  const byId = new Map(equipments.map((item) => [item.id, item]));
  const grouped = new Map<string, ComponentStockRow>();
  const materialId = info?.screenMaterialId;
  const materialName = materialId
    ? screenMaterials.find((item) => item.id === materialId)?.name ?? `Material ID: ${materialId}`
    : null;
  const slot = info?.screenSlot;
  const screenType = [
    materialName,
    slot !== undefined && slot !== null ? `Slot ${slot} mm` : null,
  ].filter(Boolean).join(" · ") || null;

  let unknownRows = 0;
  for (const interval of intervals) {
    const equipment = interval.tubeTypeId ? byId.get(interval.tubeTypeId) : undefined;
    const type = equipment?.caseType ?? "None";
    if (type === "None") unknownRows += 1;

    const supplierId = supplierIdFor(type, info);
    const supplier = supplierId
      ? suppliers.find((item) => item.id === supplierId)?.name ?? `Unknown supplier (${supplierId})`
      : null;
    const diameterMm = typeof interval.diameter === "number" && Number.isFinite(interval.diameter)
      ? interval.diameter : null;
    // A centraliser is a clamp, not extra pipe; do not sum its length.
    const jointLengthM = type !== "Centraliser" &&
      typeof interval.length === "number" && Number.isFinite(interval.length) && interval.length >= 0
      ? interval.length : null;
    const key = JSON.stringify([interval.tubeTypeId, supplierId ?? null, diameterMm, jointLengthM]);
    const existing = grouped.get(key);
    if (existing) {
      existing.quantity += 1;
      existing.totalLengthM = existing.totalLengthM === null || jointLengthM === null
        ? null : existing.totalLengthM + jointLengthM;
      continue;
    }
    grouped.set(key, {
      key,
      component: type === "None" && interval.tubeTypeId
        ? `Unknown equipment (${interval.tubeTypeId})` : COMPONENT_NAMES[type],
      supplier,
      diameterMm,
      jointLengthM,
      quantity: 1,
      totalLengthM: jointLengthM,
      screenType: type === "Screen" ? screenType : null,
    });
  }

  return {
    rows: [...grouped.values()],
    centralizersMarked: intervals.filter((row) => row.hasCentralizer).length,
    unknownRows,
  };
}
