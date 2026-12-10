import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useRef, useState } from "react";

import type { CaliperImportMeta } from "../../types/caliper.types";

type Props = {
  meta: CaliperImportMeta | null;
  isImporting: boolean;
  error: string | null;
  onImportFile: (file: File) => void;
  onClearImport: () => void;
};

export function CaliperImportCard({
  meta,
  isImporting,
  error,
  onImportFile,
  onClearImport,
}: Props) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];

    if (file) {
      onImportFile(file);
    }
  }

  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
        className={`
          flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-dashed p-5
          transition
          ${isDragging ? "border-blue-500 bg-blue-50" : "border-slate-300 bg-slate-50"}
        `}
      >
        <div>
          <p className="text-sm font-semibold text-slate-800">
            <LocalizedText messageKey="ui.importALASLogFile" /></p>
          <p className="mt-1 text-sm text-slate-500">
            <LocalizedText messageKey="ui.dropTheFileHereOrChooseIt" /></p>
        </div>

        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".las,.LAS,text/plain"
            className="hidden"
            onChange={(event) => {
              handleFiles(event.target.files);
              event.target.value = "";
            }}
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="
              h-10 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm
              hover:bg-slate-800
              disabled:cursor-not-allowed disabled:bg-slate-300
            "
          >
            {isImporting ? t("dynamic.caliperReading") : t("dynamic.chooseLas")}
          </button>

          {meta && (
            <button
              onClick={onClearImport}
              className="
                h-10 rounded-lg bg-slate-200 px-4 text-sm font-semibold text-slate-700 shadow-sm
                hover:bg-slate-300
              "
            >
              <LocalizedText messageKey="ui.clear" /></button>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {meta && (
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-4">
          <MetaItem label={t("ui.file")} value={meta.fileName} />
          <MetaItem label={t("ui.well")} value={meta.wellName} />
          <MetaItem label={t("ui.field")} value={meta.field} />
          <MetaItem label={t("ui.logged")} value={meta.date} />
          <MetaItem
            label={t("ui.depthRange")}
            value={
              meta.startDepth && meta.stopDepth
                ? `${meta.stopDepth} – ${meta.startDepth} m`
                : ""
            }
          />
          <MetaItem label={t("ui.step")} value={meta.step ? `${meta.step} m` : ""} />
          <MetaItem
            label={t("ui.bitSize")}
            value={meta.bitSize ? `${meta.bitSize} mm` : ""}
          />
          <MetaItem
            label={t("ui.caliperCurve")}
            value={t("dynamic.caliperCurveRows", { curve: meta.caliperCurve, count: meta.rowCount, filled: meta.filledCount > 0 ? t("dynamic.caliperFilled", {count: meta.filledCount}) : "" })}
          />
        </dl>
      )}
    </div>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-slate-500">{label}</dt>
      <dd className="mt-0.5 truncate font-medium text-slate-800" title={value}>
        {value || "—"}
      </dd>
    </div>
  );
}
