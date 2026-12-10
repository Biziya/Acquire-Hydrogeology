import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { formatDateTime, formatNumber, formatText } from "#shared/utils/format.ts";

/**
 * The second header band of the Completion Report sheet.
 *
 * Deliberately the same shape as CompletionInstructionTopInfo —
 * 120px / 1fr / 170px, 82px tall, 2px borders — so the two sheets line
 * up when they are printed together and read as one family.
 *
 * The contents differ because the report describes work that happened
 * rather than work to do:
 *
 *   Rig            -> Head Cement (kg), the one standalone figure the
 *                     workbook puts in this header (Completion_Report!B8)
 *   Drilled/Casing -> start and end, then the two people who signed for
 *                     it. The report has no casing row, so the freed
 *                     third row is spent on the staff rather than left
 *                     blank.
 */

type Props = {
  headCementKg: number | null;
  startDateTime: string | null;
  endDateTime: string | null;
  hydrogeologist: string;
  supervisor: string;
};

export function CompletionReportTopInfo({
  headCementKg,
  startDateTime,
  endDateTime,
  hydrogeologist,
  supervisor,
}: Props) {
  const { t } = useTranslation();
  return (
    <div className="absolute left-[8px] right-[8px] top-[112px] grid h-[82px] grid-cols-[120px_1fr_170px] gap-[4px] text-black">
      {/* Head cement, where the instruction sheet carries the rig */}
      <div className="h-full border-2 border-black bg-white text-[13px] font-bold">
        <div className="grid h-full grid-rows-[34px_1fr]">
          <div className="flex items-center justify-center border-b border-black text-center text-[11px] leading-tight">
            {t("report.headCementKg")}
          </div>

          <div className="flex items-center justify-center text-[16px] tabular">
            {formatNumber(headCementKg, { decimals: 2 })}
          </div>
        </div>
      </div>

      {/* Times, then each person on a labelled row of their own */}
      <div className="h-full border-2 border-black bg-white text-[11px] font-bold">
        {/*
          Four rows in the 82px the instruction sheet's two rows
          occupy, so grid-rows-4 divides what is actually left after
          the borders rather than three hard-coded heights that have to
          be kept adding up.
        */}
        <div className="grid h-full grid-rows-4">
          {[
            { label: t("sheet.start"), value: formatDateTime(startDateTime) },
            { label: t("sheet.end"), value: formatDateTime(endDateTime) },
            {
              label: t("sheet.hydrogeologist"),
              value: formatText(hydrogeologist),
            },
            { label: t("sheet.supervisor"), value: formatText(supervisor) },
          ].map((row, index) => (
            <div
              key={row.label}
              className={`grid grid-cols-[220px_1fr] ${
                index < 3 ? "border-b border-black" : ""
              }`}
            >
              <div className="flex items-center justify-center border-r border-black px-1 text-center leading-none">
                {row.label}
              </div>

              <div className="flex items-center justify-center px-1 text-center leading-none tabular">
                {row.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sheet title */}
      <div className="h-full border-2 border-black bg-white">
        <div className="flex h-[34px] items-center justify-center border-b border-black px-2 text-center text-[11px] font-bold">
          {t("sheet.completionData")}
        </div>

        <div className="flex h-[44px] items-center justify-center text-center text-[12px] font-bold leading-tight">
          {t("sheet.completionReport")}
        </div>
      </div>
    </div>
  );
}
