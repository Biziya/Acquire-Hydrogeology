import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { formatText } from "#shared/utils/format.ts";

import type { CompletionInstructionReportModel } from "../../types/completionInstruction.types";

interface Props {
  data: CompletionInstructionReportModel;
}

/**
 * The signature block at the foot of the completion sheet.
 *
 * The report view carried `{/* Footer area later *\/}` where this
 * belongs, so the completion sheet printed with no date and no names
 * while the tubing sheet beside it had all three. The two go out
 * together, so they have to match.
 *
 * Laid out identically to TubingInstructionFooter: same position, same
 * 420x94 box, same three localized columns. The values were already
 * being mapped - only the component was missing.
 */
export function CompletionInstructionFooter({ data }: Props) {
  const { t } = useTranslation();
  const cells = [
    { label: t("sheet.date"), value: data.createdDate },
    { label: t("sheet.hydrogeologist"), value: data.hydrogeologist },
    { label: t("sheet.supervisor"), value: data.supervisor },
  ];

  return (
    <div className="absolute bottom-[12px] right-[11px] grid h-[94px] w-[420px] grid-cols-3 border-2 border-black bg-white text-[11px] font-bold">
      {cells.map((cell, index) => (
        <div
          key={index}
          className={`grid grid-rows-2 ${
            index < cells.length - 1 ? "border-r border-black" : ""
          }`}
        >
          <div className="flex items-center justify-center border-b border-black text-center leading-tight">
            {cell.label}
          </div>

          <div className="flex items-center justify-center text-center leading-tight">
            {/*
              A dash rather than an empty cell: a blank signature line
              on a printed instruction reads as an oversight, where a
              dash reads as "not recorded".
            */}
            {formatText(cell.value)}
          </div>
        </div>
      ))}
    </div>
  );
}
