import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { TubingInstructionTopInfo as TopInfo } from "../../types/tubingInstruction.types";
import { formatNumber } from "#shared/utils/format.ts";

interface Props {
  topInfo: TopInfo;
  hasReducer?: boolean;
}

export function TubingInstructionTopInfo({ topInfo, hasReducer = false }: Props) {
  const { t } = useTranslation();
  return (
    <div className="absolute left-[8px] right-[8px] top-[112px] grid h-[82px] grid-cols-[120px_270px_1fr_170px] gap-[4px] text-black">
      {/* Rig box */}
      <div className="h-full border-2 border-black bg-white text-[13px] font-bold">
        <div className="grid h-full grid-rows-[28px_1fr]">
          <div className="flex items-center justify-center border-b border-black">
            {t("sheet.rig")}
          </div>

          <div className="flex items-center justify-center text-[16px]">
            {topInfo?.rig}
          </div>
        </div>
      </div>

      {/* Diameter summary: two casing sizes only when the string contains a reducer. */}
      <div className="h-full border-2 border-black bg-white text-[12px] font-bold">
        <div className={`grid grid-cols-[150px_1fr_1fr] border-b border-black ${hasReducer ? "h-1/3" : "h-1/2"}`}>
          <div className="flex items-center justify-center border-r border-black px-1 text-center leading-tight">
            {t("sheet.diameterMm")}
          </div>
          <div className="flex items-center justify-center border-r border-black text-[9px] uppercase">DN</div>
          <div className="flex items-center justify-center text-[9px] uppercase">OD</div>
        </div>
        <div className={`grid grid-cols-[150px_1fr_1fr] ${hasReducer ? "h-1/3 border-b border-black" : "h-1/2"}`}>
          <div className="flex items-center justify-center border-r border-black px-1 text-center text-[10px] leading-tight">
            {hasReducer ? "Upper casing" : t("sheet.tubingScreen")}
          </div>
          <div className="flex items-center justify-center border-r border-black text-[9px] uppercase">
            {formatNumber(topInfo?.diameterDn, { decimals: 0 })}
          </div>
          <div className="flex items-center justify-center text-[9px] uppercase">
            {formatNumber(topInfo?.diameterOd, { decimals: 0 })}
          </div>
        </div>
        {hasReducer && (
          <div className="grid h-1/3 grid-cols-[150px_1fr_1fr]">
            <div className="flex items-center justify-center border-r border-black px-1 text-center text-[10px] leading-tight">
              Lower casing
            </div>
            <div className="flex items-center justify-center border-r border-black text-[9px] uppercase">
              {formatNumber(topInfo?.lowerDiameterDn, { decimals: 0 })}
            </div>
            <div className="flex items-center justify-center text-[9px] uppercase">
              {formatNumber(topInfo?.lowerDiameterOd, { decimals: 0 })}
            </div>
          </div>
        )}
      </div>
      {/* Small parameter table */}
      <div className="h-full border-2 border-black bg-white text-[8px] font-bold leading-none">
        <div className="grid h-1/4 grid-cols-[1fr_82px] border-b border-black">
          <div className="flex items-center border-r border-black px-1">
            {t("sheet.centralizers")}
          </div>

          <div className="flex items-center justify-center text-[10px] font-extrabold text-red-600">
            {formatNumber(topInfo?.centralizerCount, { decimals: 0 })}
          </div>
        </div>

        <div className="grid h-1/4 grid-cols-[1fr_82px] border-b border-black">
          <div className="flex items-center border-r border-black px-1">
            {t("sheet.material")}
          </div>

          <div className="flex items-center justify-center text-[10px] font-extrabold text-red-600">
            {topInfo?.screenMaterial}
          </div>
        </div>

        <div className="grid h-1/4 grid-cols-[1fr_82px] border-b border-black">
          <div className="flex items-center border-r border-black px-1">
            {t("sheet.slotMm")}
          </div>

          <div className="flex items-center justify-center text-[10px] font-extrabold text-red-600">
            {formatNumber(topInfo?.screenSlotMm)}
          </div>
        </div>

        <div className="grid h-1/4 grid-cols-[1fr_82px]">
          <div className="flex items-center border-r border-black px-1">
            {t("sheet.threadType")}
          </div>

          <div className="flex items-center justify-center px-1 text-[8px] font-extrabold text-red-600">
            {topInfo?.threadType ?? "trapezoidal flush"}
          </div>
        </div>
      </div>
      {/* Work description + title box */}
      <div className="h-full border-2 border-black bg-white">
        <div className="flex h-[34px] items-center justify-center border-b border-black px-2 text-center text-[10px] font-bold">
          {topInfo?.description}
        </div>

        <div className="flex h-[44px] items-center justify-center text-[12px] font-bold text-center">
          {t("sheet.casingInstallation")}
        </div>
      </div>
    </div>
  );
}
