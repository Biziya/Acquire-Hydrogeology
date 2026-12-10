import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import {
  FieldLabel,
  NumberField,
  TextField,
} from "./AirliftFields";

import type {
  AirliftColumn,
  AirliftColumnKind,
  AirliftHeader,
  AirliftPipe,
  AirliftPipeRole,
} from "../../types/airlift.types";

type Props = {
  header: AirliftHeader;
  isReadOnly: boolean;
  isDerivedReadOnly?: boolean;
  onUpdateField: <K extends keyof AirliftHeader>(
    field: K,
    value: AirliftHeader[K],
  ) => void;
  onUpdatePipe: (role: AirliftPipeRole, patch: Partial<AirliftPipe>) => void;
  onUpdateColumn: (
    kind: AirliftColumnKind,
    patch: Partial<AirliftColumn>,
  ) => void;
};

export function AirliftHeaderCard({
  header,
  isReadOnly,
  isDerivedReadOnly = false,
  onUpdateField,
  onUpdatePipe,
  onUpdateColumn,
}: Props) {
  const { t } = useTranslation();
  return (
    <div className="mb-5 grid gap-4 xl:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          <LocalizedText messageKey="ui.wellAndWaterLevels" /></h2>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <FieldLabel label={t("ui.wellID")}>
            <TextField
disabled={isReadOnly}
              maxLength={64}
              value={header.wellId}
              onChange={(value) => onUpdateField("wellId", value)}
            />
          </FieldLabel>

          <FieldLabel label={t("sheet.date")}>
            <input
              type="date"
              value={header.date}
              disabled={isReadOnly}
              onChange={(event) => onUpdateField("date", event.target.value)}
              className="
                h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800
                outline-none transition
                focus:border-blue-500 focus:ring-2 focus:ring-blue-100
                disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-600
              "
            />
          </FieldLabel>

          <FieldLabel label={t("ui.stickUp")} unit="m">
            <NumberField
disabled={isReadOnly}
              value={header.stickUpM}
              onChange={(value) => onUpdateField("stickUpM", value)}
            />
          </FieldLabel>

          <FieldLabel label={t("ui.staticLevelBefore")} unit="m">
            <NumberField
disabled={isReadOnly}
              value={header.staticLevelBeforeM}
              onChange={(value) => onUpdateField("staticLevelBeforeM", value)}
            />
          </FieldLabel>

          <FieldLabel label={t("ui.staticLevelAfter")} unit="m">
            <NumberField
disabled={isReadOnly}
              value={header.staticLevelAfterM}
              onChange={(value) => onUpdateField("staticLevelAfterM", value)}
            />
          </FieldLabel>

          <FieldLabel label={t("ui.theoreticalDepth")} unit="m">
            <NumberField
disabled={isReadOnly || isDerivedReadOnly}
              value={header.theoreticalDepthM}
              onChange={(value) => onUpdateField("theoreticalDepthM", value)}
            />
          </FieldLabel>

          <FieldLabel label={t("ui.screenTop")} unit="m">
            <NumberField
disabled={isReadOnly || isDerivedReadOnly}
              value={header.screenTopM}
              onChange={(value) => onUpdateField("screenTopM", value)}
            />
          </FieldLabel>

          <FieldLabel label={t("ui.screenBottom")} unit="m">
            <NumberField
disabled={isReadOnly || isDerivedReadOnly}
              value={header.screenBottomM}
              onChange={(value) => onUpdateField("screenBottomM", value)}
            />
          </FieldLabel>

          <div />

          <FieldLabel label={t("ui.depthBefore")} unit="m">
            <NumberField
disabled={isReadOnly}
              value={header.holeDepthBeforeM}
              onChange={(value) => onUpdateField("holeDepthBeforeM", value)}
            />
          </FieldLabel>

          <FieldLabel label={t("ui.depthAfter")} unit="m">
            <NumberField
disabled={isReadOnly}
              value={header.holeDepthAfterM}
              onChange={(value) => onUpdateField("holeDepthAfterM", value)}
            />
          </FieldLabel>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          <LocalizedText messageKey="ui.pipesAndColumns" /></h2>

        <FieldLabel label="Airlift type">
          <select
            disabled={isReadOnly}
            value={header.airliftTypeId ?? "DOUBLE"}
            onChange={(event) =>
              onUpdateField("airliftTypeId", event.target.value as "SINGLE" | "DOUBLE")
            }
            className="mb-4 h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800 disabled:bg-slate-50"
          >
            <option value="SINGLE">Single column</option>
            <option value="DOUBLE">Double column</option>
          </select>
        </FieldLabel>

        <div className="mb-4 overflow-hidden rounded-lg border border-slate-200">
          <div className="grid grid-cols-[110px_1fr_1fr] items-center gap-2 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
            <span><LocalizedText messageKey="ui.pipes" /></span>
            <span><LocalizedText messageKey="ui.typePVCSS" /></span>
            <span className="text-right"><LocalizedText messageKey="ui.insideMm" /></span>
          </div>

          {(["casing", "screen"] as const).map((role) => (
            <div
              key={role}
              className="grid grid-cols-[110px_1fr_1fr] items-center gap-2 border-t border-slate-100 px-3 py-2"
            >
              <span className="text-sm font-medium capitalize text-slate-700">
                {role}
              </span>

              <TextField
disabled={isReadOnly || isDerivedReadOnly}
                maxLength={100}
              value={header[role].type}
                placeholder={t("ui.pvc")}
                onChange={(value) => onUpdatePipe(role, { type: value })}
              />

              <NumberField
disabled={isReadOnly || isDerivedReadOnly}
                value={header[role].insideDiameterMm}
                onChange={(value) =>
                  onUpdatePipe(role, { insideDiameterMm: value })
                }
              />
            </div>
          ))}
        </div>

        <div className="mb-4 overflow-hidden rounded-lg border border-slate-200">
          <div className="grid grid-cols-[140px_1fr_1fr_1fr] items-center gap-2 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
            <span><LocalizedText messageKey="ui.columns" /></span>
            <span><LocalizedText messageKey="ui.type" /></span>
            <span className="text-right"><LocalizedText messageKey="ui.mm" /></span>
            <span className="text-right"><LocalizedText messageKey="ui.depthM" /></span>
          </div>

          {(
            [
              { kind: "air", label: "Air column", column: header.airColumn },
              ...(header.airliftTypeId === "SINGLE" ? [] : [{
                kind: "water" as const,
                label: "Water column",
                column: header.waterColumn,
              }]),
            ] as const
          ).map(({ kind, label, column }) => (
            <div
              key={kind}
              className="grid grid-cols-[140px_1fr_1fr_1fr] items-center gap-2 border-t border-slate-100 px-3 py-2"
            >
              <span className="text-sm font-medium text-slate-700">
                {label}
              </span>

              <TextField
disabled={isReadOnly}
                maxLength={100}
              value={column.type}
                onChange={(value) => onUpdateColumn(kind, { type: value })}
              />

              <NumberField
disabled={isReadOnly}
                value={column.diameterMm}
                onChange={(value) => onUpdateColumn(kind, { diameterMm: value })}
              />

              <NumberField
disabled={isReadOnly}
                value={column.depthM}
                onChange={(value) => onUpdateColumn(kind, { depthM: value })}
              />
            </div>
          ))}
        </div>

        <FieldLabel label={t("ui.typeOfCompressor")}>
          <TextField
disabled={isReadOnly}
            maxLength={100}
              value={header.compressorType}
            onChange={(value) => onUpdateField("compressorType", value)}
          />
        </FieldLabel>
      </section>
    </div>
  );
}
