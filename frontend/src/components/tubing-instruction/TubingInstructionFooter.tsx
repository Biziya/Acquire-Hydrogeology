import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { TubingInstructionReportModel } from "../../types/tubingInstruction.types";

interface Props {
  data: TubingInstructionReportModel;
}

export function TubingInstructionFooter({ data }: Props) {
  const { t } = useTranslation();
  return (
    <div className="absolute bottom-[12px] right-[11px] grid h-[94px] w-[420px] grid-cols-3 border-2 border-black bg-white text-[11px] font-bold">
      <div className="grid grid-rows-2 border-r border-black">
        <div className="flex items-center justify-center border-b border-black text-center leading-tight">
          {t("sheet.date")}
        </div>

        <div className="flex items-center justify-center text-center leading-tight">
          {data.createdDate}
        </div>
      </div>

      <div className="grid grid-rows-2 border-r border-black">
        <div className="flex items-center justify-center border-b border-black text-center leading-tight">
          {t("sheet.hydrogeologist")}
        </div>

        <div className="flex items-center justify-center text-center leading-tight">
          {data.hydrogeologist}
        </div>
      </div>

      <div className="grid grid-rows-2">
        <div className="flex items-center justify-center border-b border-black text-center leading-tight">
          {t("sheet.supervisor")}
        </div>

        <div className="flex items-center justify-center text-center leading-tight">
          {data.supervisor}
        </div>
      </div>
    </div>
  );
}
