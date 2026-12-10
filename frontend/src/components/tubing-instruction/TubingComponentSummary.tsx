import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { CasingEquipment, ScreenMaterial, Supplier } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "../../types/generalInfo.types";
import type { TubingInterval } from "../../types/tubingInstruction.types";
import { tubingComponentSummary } from "../../utils/tubingComponentSummary.ts";

type Props = {
  intervals: TubingInterval[];
  casingEquipments: CasingEquipment[];
  generalInfo: GeneralInfo | null;
  suppliers: Supplier[];
  screenMaterials: ScreenMaterial[];
};

function metres(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(2)} m`;
}

export function TubingComponentSummary({
  intervals, casingEquipments, generalInfo, suppliers, screenMaterials,
}: Props) {
  const { t } = useTranslation();
  const componentName: Record<string, string> = {
    "Unknown equipment": t("tubing.unknownEquipment"),
    "Upper casing": t("tubing.upperCasing"),
    "Lower casing": t("tubing.lowerCasing"),
    "Screen": t("sheet.screen"),
    "Crossover": t("tubing.crossover"),
    "Centraliser": t("tubing.centraliser"),
    "Bottom cap": t("sheet.bottomCap"),
    "Head cap": t("tubing.headCap"),
  };
  const materialId = generalInfo?.screenMaterialId;
  const materialName = materialId
    ? screenMaterials.find((row) => row.id === materialId)?.name ??
      t("tubing.materialWithId", { id: materialId })
    : null;
  const slot = generalInfo?.screenSlot;
  const screenTypeName = [
    materialName,
    slot !== null && slot !== undefined ? t("tubing.slot", { size: slot }) : null,
  ].filter(Boolean).join(" · ");

  const summary = tubingComponentSummary(
    intervals, casingEquipments, generalInfo, suppliers, screenMaterials,
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-2 text-[13px] font-semibold text-slate-900">
        {t("tubing.componentSummary")}
      </h2>
      {summary.rows.length === 0 ? (
        <p className="text-xs text-slate-500">{t("tubing.noIntervals")}</p>
      ) : (
        <div className="space-y-2">
          {summary.rows.map((row) => (
            <div key={row.key} className="rounded-md border border-slate-200 p-2 text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="font-semibold text-slate-900">{row.component.startsWith("Unknown equipment (")
                  ? t("tubing.unknownEquipmentWithId", { id: row.component.slice(19, -1) })
                  : componentName[row.component] ?? row.component}</span>
                <span className="text-slate-600">{row.supplier?.startsWith("Unknown supplier (")
                  ? t("tubing.unknownSupplierWithId", { id: row.supplier.slice(18, -1) })
                  : row.supplier ?? t("tubing.supplierMissing")}</span>
              </div>
              {row.screenType && (
                <div className="mt-1 text-slate-600">{screenTypeName || t("sheet.screen")}</div>
              )}
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 tabular-nums text-slate-700">
                <span>{t("tubing.diameterLabel", { diameter: row.diameterMm ?? "—" })}</span>
                <span>{t("tubing.jointLength", { length: metres(row.jointLengthM) })}</span>
                <span>{t("tubing.quantity", { count: row.quantity })}</span>
                <span className="font-semibold">{t("tubing.totalLength", { length: metres(row.totalLengthM) })}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-slate-600">
        {t("tubing.centralizersMarked", { count: summary.centralizersMarked })}
      </p>
      {summary.unknownRows > 0 && (
        <p className="mt-1 text-xs text-red-700">
          {t("tubing.unknownRows", { count: summary.unknownRows })}
        </p>
      )}
      <p className="mt-2 text-[11px] text-slate-500">
        {t("tubing.summaryNote")}
      </p>
    </section>
  );
}
