import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { RefObject } from "react";
import { BLANK_LOG_ENTRY_ROWS, BLANK_LOG_ROD_ROWS } from "../../utils/blankForm.ts";

type Props = {
  printRef: RefObject<HTMLDivElement | null>;
  holeId: string;
  projectId: string;
  subcontractor: string;
  hydrogeologist: string;
  supervisor: string;
  phases: string[];
};

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-black px-2 py-1">
      <div className="text-[8px] leading-tight text-black">{label}</div>
      <div className="min-h-[14px] text-[11px] font-semibold leading-tight">{value}</div>
    </div>
  );
}

function BlankCell() {
  return <td className="h-[18px] border border-black p-0" />;
}

/** A fixed A4 portrait page; the signature area is reserved below the tables. */
const pageStyle = {
  width: "210mm",
  height: "297mm",
  boxSizing: "border-box" as const,
  position: "relative" as const,
  padding: "16px",
  overflow: "hidden" as const,
  backgroundColor: "white",
  color: "black",
};

export function LogCompletionBlankForm({
  printRef,
  holeId,
  projectId,
  subcontractor,
  hydrogeologist,
  supervisor,
  phases,
}: Props) {
  const { t } = useTranslation();

  const wellHeader = (
    <div className="mb-2 grid grid-cols-5 gap-0">
      <Field label={t("sheet.project")} value={projectId} />
      <Field label={t("sheet.holeNo")} value={holeId} />
      <Field label={t("sheet.subcontractor")} value={subcontractor} />
      <Field label={t("sheet.hydrogeologist")} value={hydrogeologist} />
      <Field label={t("sheet.supervisor")} value={supervisor} />
    </div>
  );

  return (
    <div className="hidden print:block">
      <div ref={printRef} className="bg-white text-black">
        {/* Page 1: both field tables reach down towards the signature footer. */}
        <section
          style={{ ...pageStyle, breakAfter: "page", pageBreakAfter: "always" }}
          className="print-plain"
        >
          <div className="mb-2 flex items-baseline justify-between">
            <h1 className="text-[13px] font-bold">{t("sheet.completionLog")}</h1>
            <span className="text-[9px] uppercase tracking-wide">{t("sheet.blankRigForm")}</span>
          </div>
          {wellHeader}
          <div className="mb-3 grid grid-cols-2 gap-0">
            <Field label={t("sheet.startDateTime")} value="" />
            <Field label={t("sheet.endDateTime")} value="" />
          </div>

          <div className="flex gap-3">
            <div className="w-[26%] shrink-0">
              <h2 className="mb-1 text-[10px] font-bold">{t("sheet.injectionRods")}</h2>
              <table className="w-full table-fixed border-collapse text-[9px]">
                <thead>
                  <tr>
                    <th className="border border-black px-1 py-0.5">N°</th>
                    <th className="border border-black px-1 py-0.5">L (m)</th>
                    <th className="border border-black px-1 py-0.5">{t("sheet.cumulativeLengthM")}</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: BLANK_LOG_ROD_ROWS }, (_, index) => (
                    <tr key={index} style={{ height: "18px" }}>
                      <td className="border border-black px-1 text-center">{index + 1}</td>
                      <td className="border border-black px-1 text-center">6</td>
                      <td className="border border-black px-1 text-center">{(index + 1) * 6}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="mb-1 text-[10px] font-bold">{t("sheet.completionLog")}</h2>
              <table className="w-full table-fixed border-collapse text-[9px]">
                <thead>
                  <tr>
                    <th className="border border-black px-0.5 py-0.5">{t("sheet.from")}</th>
                    <th className="border border-black px-0.5 py-0.5">{t("sheet.to")}</th>
                    <th className="border border-black px-0.5 py-0.5">{t("sheet.hours")}</th>
                    <th className="border border-black px-0.5 py-0.5">{t("sheet.bottom")}</th>
                    <th className="border border-black px-0.5 py-0.5">{t("sheet.top")}</th>
                    <th className="border border-black px-0.5 py-0.5">{t("sheet.phase")}</th>
                    <th className="border border-black px-0.5 py-0.5">{t("sheet.bags")}</th>
                    <th className="border border-black px-0.5 py-0.5">{t("sheet.weight")} (kg)</th>
                    <th className="w-[19%] border border-black px-0.5 py-0.5">{t("sheet.comment")}</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: BLANK_LOG_ENTRY_ROWS }, (_, index) => (
                    <tr key={index} style={{ height: "18px" }}>
                      {Array.from({ length: 9 }, (_, column) => <BlankCell key={column} />)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="absolute right-4 bottom-[32px] left-4 grid grid-cols-2 gap-6 text-[9px]">
            <div>
              {t("sheet.signatureHydro")}
              <div className="mt-4 border-b border-black" />
            </div>
            <div>
              {t("sheet.signatureSupervisor")}
              <div className="mt-4 border-b border-black" />
            </div>
          </div>
        </section>

        {/* Page 2: phase reference is separate so it does not shorten rod rows. */}
        <section style={{ ...pageStyle, height: "auto", minHeight: "297mm", overflow: "visible" }} className="print-plain">
          <div className="mb-2 flex items-baseline justify-between">
            <h1 className="text-[13px] font-bold">{t("sheet.phases")}</h1>
            <span className="text-[9px] uppercase tracking-wide">{t("sheet.blankRigForm")}</span>
          </div>
          {wellHeader}
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                <th className="w-[55px] border border-black px-2 py-2 text-center">N°</th>
                <th className="border border-black px-2 py-2 text-left">{t("sheet.phases")}</th>
              </tr>
            </thead>
            <tbody>
              {phases.length === 0 ? (
                <tr><td className="border border-black px-2 py-2" colSpan={2}>{t("sheet.noPhases")}</td></tr>
              ) : (
                phases.map((phase, index) => (
                  <tr key={`${index}-${phase}`}>
                    <td className="border border-black px-2 py-2 text-center">{index + 1}</td>
                    <td className="border border-black px-2 py-2">{phase}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
