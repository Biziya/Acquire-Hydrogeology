import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { FieldLabel, NumberField, TextField } from "./AirliftFields";
import { WaterQualitySelect } from "#shared/form/WaterQualitySelect.tsx";

import { employeeName } from "#shared/utils/employeeName.ts";
import type { Employee } from "#shared/types/common.types.ts";

import type { AirliftReception } from "../../types/airlift.types";

type Props = {
  reception: AirliftReception;
  isReadOnly: boolean;
  employees: Employee[];
  onUpdateField: <K extends keyof AirliftReception>(
    field: K,
    value: AirliftReception[K],
  ) => void;
};

export function AirliftReceptionCard({
  reception,
  isReadOnly,
  employees,
  onUpdateField,
}: Props) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          <LocalizedText messageKey="ui.receptionParameters" /></h2>

        <div className="grid grid-cols-2 gap-3">
          <FieldLabel label={t("sheet.finalDepth")} unit="m">
            <NumberField
              disabled={isReadOnly}
              value={reception.finalDepthM}
              onChange={(value) => onUpdateField("finalDepthM", value)}
            />
          </FieldLabel>

          <FieldLabel label={t("ui.receptionFlowrate2")} unit="m³/h">
            <NumberField
              disabled={isReadOnly}
              value={reception.receptionFlowRateM3h}
              onChange={(value) =>
                onUpdateField("receptionFlowRateM3h", value)
              }
            />
          </FieldLabel>

          <FieldLabel label={t("ui.qualityOfWater")}>
            <WaterQualitySelect
              disabled={isReadOnly}
              value={reception.waterQuality}
              onChange={(value) => onUpdateField("waterQuality", value)}
            />
          </FieldLabel>

          <FieldLabel label={t("ui.sprAfterDevelopment2")}>
            <input
              type="date"
              disabled={isReadOnly}
              value={reception.sprAfterDevelopment ?? ""}
              onChange={(event) =>
                onUpdateField("sprAfterDevelopment", event.target.value || null)
              }
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-600"
            />
          </FieldLabel>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          <LocalizedText messageKey="ui.validation" /></h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <FieldLabel label={t("sheet.supervisor")}>
            <select
              disabled={isReadOnly}
              value={reception.supervisorId ?? ""}
              onChange={(event) => {
                const selected = employees.find((item) => String(item.id) === event.target.value);
                onUpdateField("supervisorId", selected ? Number(selected.id) : null);
                onUpdateField("supervisor", selected ? employeeName(selected) : "");
              }}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800 disabled:bg-slate-50"
            >
              <option value="">Select supervisor</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employeeName(employee)}
                </option>
              ))}
            </select>
            {!reception.supervisorId && !!reception.supervisor && (
              <p className="mt-1 text-xs text-amber-700">
                Previous name (not linked): {reception.supervisor}
              </p>
            )}
          </FieldLabel>

          <FieldLabel label={t("ui.compressorOperator")}>
            <TextField
              disabled={isReadOnly}
              maxLength={200}
              value={reception.compressorOperator}
              onChange={(value) => onUpdateField("compressorOperator", value)}
            />
          </FieldLabel>

          <FieldLabel label={t("sheet.hydrogeologist")}>
            <select
              disabled={isReadOnly}
              value={reception.hydrogeologistId ?? ""}
              onChange={(event) => {
                const selected = employees.find((item) => String(item.id) === event.target.value);
                onUpdateField("hydrogeologistId", selected ? Number(selected.id) : null);
                onUpdateField("hydrogeologist", selected ? employeeName(selected) : "");
              }}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800 disabled:bg-slate-50"
            >
              <option value="">Select hydrogeologist</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employeeName(employee)}
                </option>
              ))}
            </select>
            {!reception.hydrogeologistId && !!reception.hydrogeologist && (
              <p className="mt-1 text-xs text-amber-700">
                Previous name (not linked): {reception.hydrogeologist}
              </p>
            )}
          </FieldLabel>
        </div>
      </section>
    </div>
  );
}
