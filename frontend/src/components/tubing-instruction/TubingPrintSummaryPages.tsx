import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { tubingFeedbackLabels } from "#shared/i18n/tubingFeedbackLabels.ts";
import type { CasingEquipment, ScreenMaterial, Supplier } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "../../types/generalInfo.types.ts";
import type { TubingInstructionReportModel } from "../../types/tubingInstruction.types.ts";
import { tubingComponentSummary } from "../../utils/tubingComponentSummary.ts";
import { InstructionHeader } from "#shared/ui/InstructionHeader.tsx";
import { TubingInstructionFooter } from "./TubingInstructionFooter";
import { TubingSectionTotals } from "./TubingSectionTotals";

type Props = {
  report: TubingInstructionReportModel;
  casingEquipments: CasingEquipment[];
  generalInfo: GeneralInfo | null;
  suppliers: Supplier[];
  screenMaterials: ScreenMaterial[];
  subPurpose: string | null;
};

// Fixed A4 sheets (794x1123): keep data above the signature/footer's 116px.
// Pagination is by group rather than individual pipe so a long summary
// continues cleanly without being cut off at the bottom of an A4 sheet.
const ROWS_PER_PRINT_PAGE = 6;

function metres(value: number | null): string {
  return value == null ? "—" : `${value.toFixed(2)} m`;
}

export function TubingPrintSummaryPages({
  report, casingEquipments, generalInfo, suppliers, screenMaterials, subPurpose,
}: Props) {
  const { t, locale } = useTranslation();
  const summary = tubingComponentSummary(
    report.intervals, casingEquipments, generalInfo, suppliers, screenMaterials,
  );
  const pages = Array.from(
    { length: Math.max(1, Math.ceil(summary.rows.length / ROWS_PER_PRINT_PAGE)) },
    (_, index) => summary.rows.slice(
      index * ROWS_PER_PRINT_PAGE, (index + 1) * ROWS_PER_PRINT_PAGE,
    ),
  );
  const headerData = {
    projectNo: report.projectNo,
    wellNo: report.wellNo,
    x: report.coordX,
    y: report.coordY,
    z: report.coordZ,
    contractor: report.subContractor,
  };

  return (
    <div className="hidden print:block">
      {pages.map((rows, pageIndex) => (
        <div
          key={pageIndex}
          className="print-exact relative mx-auto h-[1123px] w-[794px] overflow-hidden bg-white text-black print:mx-0 print:shadow-none"
          style={{ breakBefore: "page", pageBreakBefore: "always" }}
        >
          <InstructionHeader data={headerData} />
          <div className="absolute bottom-[116px] left-[18px] right-[18px] top-[196px] overflow-hidden">
            <h2 className="mb-3 text-center text-[20px] font-bold">
              {t("tubing.componentSummary")}
              {pages.length > 1 ? ` (${pageIndex + 1}/${pages.length})` : ""}
            </h2>
            <table className="w-full table-fixed border-collapse text-[12px]">
              <thead>
                <tr className="bg-slate-100 text-left">
                  <th className="w-[23%] border border-black p-2">{t("tubing.componentSummary")}</th>
                  <th className="w-[23%] border border-black p-2">{tubingFeedbackLabels[locale].printSupplier}</th>
                  <th className="w-[12%] border border-black p-2">DN (mm)</th>
                  <th className="w-[13%] border border-black p-2">{t("sheet.length")}</th>
                  <th className="w-[10%] border border-black p-2">{tubingFeedbackLabels[locale].printQuantity}</th>
                  <th className="w-[19%] border border-black p-2">{t("tubing.totalString")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key} className="break-inside-avoid">
                    <td className="border border-black px-2 py-2">{row.component}{row.screenType ? ` · ${row.screenType}` : ""}</td>
                    <td className="border border-black px-2 py-2">{row.supplier ?? "—"}</td>
                    <td className="border border-black px-2 py-2 text-right tabular-nums">{row.diameterMm ?? "—"}</td>
                    <td className="border border-black px-2 py-2 text-right tabular-nums">{metres(row.jointLengthM)}</td>
                    <td className="border border-black px-2 py-2 text-right tabular-nums">{row.quantity}</td>
                    <td className="border border-black px-2 py-2 text-right font-semibold tabular-nums">{metres(row.totalLengthM)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pageIndex === pages.length - 1 && (
              <div className="mt-3 grid grid-cols-[1fr_1.2fr] gap-6">
                <div className="space-y-1 text-[13px]">
                  <p className="font-semibold">{t("tubing.centralizersMarked", { count: summary.centralizersMarked })}</p>
                  {summary.unknownRows > 0 && (
                    <p className="text-red-700">{t("tubing.unknownRows", { count: summary.unknownRows })}</p>
                  )}
                </div>
                <div className="[&>section]:border-black [&>section]:shadow-none">
                  <TubingSectionTotals
                    intervals={report.intervals}
                    casingEquipments={casingEquipments}
                    tubingBottomDepth={report.diagram.tubingBottomDepth}
                    subPurpose={subPurpose}
                  />
                </div>
              </div>
            )}
          </div>
          <TubingInstructionFooter data={report} />
        </div>
      ))}
    </div>
  );
}
