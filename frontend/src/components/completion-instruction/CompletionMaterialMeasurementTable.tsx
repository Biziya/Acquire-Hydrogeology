import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type {
  FillingMaterial,
  FillingMaterialMeasurement,
} from "../../types/completionInstruction.types";
import { MATERIAL_COLOUR } from "./completionMaterial.utils";

interface Props {
  material: FillingMaterial;
  measurement: FillingMaterialMeasurement;
  supplier?: string;
}

function display(value: number | null): string {
  return value === null ? "—" : String(value);
}

export function CompletionMaterialMeasurementTable({
  material,
  measurement,
  supplier,
}: Props) {
  const { t } = useTranslation();
  const colour = MATERIAL_COLOUR[material.materialType];
  const headerCellStyle = {
    backgroundColor: colour.fill,
    color: colour.text,
  };
  const weightCellStyle = {
    backgroundColor: colour.fill,
    color: colour.text,
  };

  return (
    <table className="w-[260px] table-fixed border-collapse bg-white text-[10px] leading-tight text-black">
      <colgroup>
        <col style={{ width: 100 }} />
        <col style={{ width: 80 }} />
        <col style={{ width: 80 }} />
      </colgroup>
      <tbody>
        <tr>
          <td
            className="border border-black px-1 py-1"
            style={headerCellStyle}
          />
          <td
            className="border border-black px-1 py-1 text-center text-[9px] font-bold"
            style={headerCellStyle}
          >
            {t("sheet.theoretical")}
          </td>
          <td
            className="border border-black px-1 py-1 text-center text-[9px] font-bold"
            style={headerCellStyle}
          >
            {t("sheet.caliper")}
          </td>
        </tr>
        <tr>
          <td className="border border-black px-1 py-1 font-bold">
            {t("sheet.volume")} ({measurement.volumeMeasurementUnit})
          </td>
          <td className="border border-black px-1 py-1 text-center font-semibold">
            {measurement.volumeTheoretical}
          </td>
          <td className="border border-black px-1 py-1 text-center font-semibold">
            {display(measurement.volumeCaliper)}
          </td>
        </tr>
        <tr>
          <td className="border border-black px-1 py-1 font-bold">
            {t("sheet.weight")} ({measurement.weightMeasurementUnit})
          </td>
          <td
            className="border border-black px-1 py-1 text-center text-[11px] font-extrabold"
            style={weightCellStyle}
          >
            {measurement.weightTheoretical} {measurement.weightMeasurementUnit}
          </td>
          <td
            className="border border-black px-1 py-1 text-center text-[11px] font-extrabold"
            style={weightCellStyle}
          >
            {display(measurement.weightCaliper)}{" "}
            {measurement.weightMeasurementUnit}
          </td>
        </tr>
        <tr>
          <td className="border border-black px-1 py-1 font-bold">
            {t("sheet.bag")} ({measurement.bagSize} kg)
          </td>
          <td className="border border-black px-1 py-1 text-center text-[11px] font-extrabold">
            {measurement.bagTheoretical}
          </td>
          <td className="border border-black px-1 py-1 text-center text-[11px] font-extrabold">
            {display(measurement.bagCaliper)}
          </td>
        </tr>
        <tr>
          <td className="border border-black px-1 py-1 font-bold">
            {t("ui.suppliers")}
          </td>
          <td
            colSpan={2}
            className="border border-black px-1 py-1 text-center font-semibold break-words"
          >
            {supplier?.trim() || "—"}
          </td>
        </tr>
      </tbody>
    </table>
  );
}
