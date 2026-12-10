import { useTranslation } from "../../i18n/useTranslation.ts";
import type { TubingInstructionTopInfo as Params } from "../../types/tubingInstruction.types";

interface Props {
  params: Params;
}

export function TubingInstructionTopParams({ params }: Props) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-[1fr_1fr] border-b-2 border-black text-[8px] leading-tight">
      <div className="grid grid-cols-4 border-r-2 border-black text-center">
        <div className="col-span-2 border-r border-black font-bold">
          {t("sheet.diameter")}
        </div>
        <div className="border-r border-black font-bold">DN</div>
        <div className="font-bold">OD</div>

        <div className="col-span-2 border-r border-t border-black font-bold">
          {t("sheet.tubing")}
        </div>
        <div className="border-r border-t border-black font-bold text-red-600">
          {params.diameterDn}
        </div>
        <div className="border-t border-black font-bold">
          {params.diameterOd}
        </div>

        <div className="col-span-2 border-r border-t border-black font-bold">
          {t("sheet.screen")}
        </div>
        <div className="border-r border-t border-black font-bold text-red-600">
          {params.diameterDn}
        </div>
        <div className="border-t border-black font-bold">
          {params.diameterOd}
        </div>
      </div>

      <div className="grid grid-cols-[1fr_56px]">
        <div className="border-r border-black">
          <div className="border-b border-black px-1 font-bold">
            {t("sheet.control")}
          </div>
          <div className="border-b border-black px-1 font-bold">
            {t("sheet.maximumMaterial")}
          </div>
          <div className="border-b border-black px-1 font-bold">
            {t("sheet.upperScreenSlot")}
          </div>
          <div className="px-1 font-bold">{t("sheet.gravelMm")}</div>
        </div>

        <div className="text-center font-bold text-red-600">
          <div className="border-b border-black">
            {params.temperatureControl}
          </div>
          <div className="border-b border-black">{params.screenMaterial}</div>
          <div className="border-b border-black">{params.screenSlotMm}</div>
          <div>{params.gravelSizeMm}</div>
        </div>
      </div>
    </div>
  );
}
