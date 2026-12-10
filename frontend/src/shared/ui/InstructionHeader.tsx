import type { Locale } from "#shared/i18n/locales.ts";
import type { InstructionHeaderModel } from "#shared/types/common.types.ts";
import beLogo from "../../assets/BE-logo_color_black.svg";

interface Props {
  data: InstructionHeaderModel;
  /** Optional translated labels for the Final Report only. Other sheets unchanged. */
  locale?: Locale;
}

export function InstructionHeader({ data, locale }: Props) {
  const labels = locale === "fr" ? {
    hydro: "HYDROGÉOLOGIE", projectTop: "Projet", projectBottom: "N° de projet",
    wellTop: "Forage", wellBottom: "N° de forage", companyTop: "Entreprise", companyBottom: "Sous-traitant",
  } : locale === "en" ? {
    hydro: "HYDROGEOLOGY", projectTop: "Project", projectBottom: "Project No",
    wellTop: "Well", wellBottom: "Well No", companyTop: "Company", companyBottom: "Subcontractor",
  } : locale === "mn" ? {
    hydro: "ГИДРОГЕОЛОГИ", projectTop: "Төсөл", projectBottom: "Төслийн №",
    wellTop: "Цооног", wellBottom: "Цооногийн №", companyTop: "Компани", companyBottom: "Гүйцэтгэгч",
  } : null;
  return (
    <div className="absolute left-[8px] right-[8px] top-[8px] grid h-[95px] grid-cols-[250px_250px_1fr] gap-[4px] text-[12px] leading-none">
      {/* Logo / company block */}
      <div className="h-full overflow-hidden border-2 border-black bg-white p-1">
        <div className="flex h-[36px] items-center justify-center overflow-hidden">
          <img
            className="block h-[71px] max-w-[220px] object-contain"
            src={beLogo}
          />
        </div>

        <div className="mt-1 border-t border-black pt-1 text-center text-[10px] font-semibold italic">
          <div className="py-0.5 text-[11px] font-bold">{labels?.hydro ?? "ГИДРОГЕОЛОГИ"}</div>
          <div className="py-0.5 text-[11px] font-bold">{labels ? "" : "HYDROGEOLOGY"}</div>
        </div>
      </div>

      {/* Project / coordinates block */}
      <div className="h-full border-2 border-black bg-white">
        <HeaderDoubleRow
          topLabel={labels?.projectTop ?? "Төсөл No"}
          bottomLabel={labels?.projectBottom ?? "Project No"}
          value={data.projectNo}
        />
        <HeaderRow label="X" value={data.x ?? ""} />
        <HeaderRow label="Y" value={data.y ?? ""} />
        <HeaderRow label="Z" value={data.z ?? ""} />
      </div>

      {/* Well / contractor block */}
      <div className="h-full border-2 border-black bg-white">
        <HeaderDoubleRow
          topLabel={labels?.wellTop ?? "Цооногийн No"}
          bottomLabel={labels?.wellBottom ?? "Well No"}
          value={data.wellNo ?? ""}
          className="h-[45px]"
        />

        <HeaderDoubleRow
          topLabel={labels?.companyTop ?? "Компани"}
          bottomLabel={labels?.companyBottom ?? "Subcontractor"}
          value={data.contractor ?? ""}
          className="h-[46px] border-b-0"
        />
      </div>
    </div>
  );
}

interface HeaderRowProps {
  label: string;
  value: string;
}

function HeaderRow({ label, value }: HeaderRowProps) {
  return (
    <div className="grid h-[18px] grid-cols-[80px_1fr] border-b border-black last:border-b-0">
      <div className="flex items-center border-r border-black px-1 text-[10px] font-bold italic">
        {label}
      </div>

      <div className="flex items-center justify-center px-1 text-[11px] font-bold">
        {value}
      </div>
    </div>
  );
}

interface HeaderDoubleRowProps {
  topLabel: string;
  bottomLabel: string;
  value: string;
  className?: string;
}

function HeaderDoubleRow({
  topLabel,
  bottomLabel,
  value,
  className = "h-[36px]",
}: HeaderDoubleRowProps) {
  return (
    <div
      className={`grid grid-cols-[80px_1fr] border-b border-black ${className}`}
    >
      <div className="grid grid-rows-2 border-r border-black">
        <div className="flex items-center px-1 text-[10px] font-bold italic">
          {topLabel}
        </div>

        <div className="flex items-center border-t border-black px-1 text-[10px] font-bold italic">
          {bottomLabel}
        </div>
      </div>

      <div className="flex items-center justify-center px-1 text-center text-[11px] font-bold">
        {value}
      </div>
    </div>
  );
}
