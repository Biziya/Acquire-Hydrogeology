import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { finalReportText, finalZoneName } from "./finalReportText.ts";
import { formatNumber, formatText } from "#shared/utils/format.ts";

/**
 * One zone's measurements, built like the Completion Instruction's
 * material tables: bordered, bilingual in the left label column, the material
 * named in a caption above rather than in a column of its own.
 *
 * Three value columns rather than the workbook's two. Bulk density is
 * the realised volume over the caliper volume, so putting Caliper
 * between Theoretical and Realised shows the divisor on the same table
 * as the result — on the sheet it is a number you have to take on
 * trust.
 */

export type FinalReportZoneTableData = {
  marker: string;
  labelMn: string;
  labelEn: string;
  supplier: string;

  topM: number | null;
  bottomM: number | null;
  thicknessM: number | null;

  theoreticalVolumeLitres: number | null;
  theoreticalWeightKg: number | null;

  caliperVolumeLitres: number | null;
  caliperWeightKg: number | null;

  realisedVolumeLitres: number | null;
  realisedWeightKg: number | null;

  bulkDensity: number | null;

  /** The zone's colour, behind the whole table. */
  rowFill: string;
  markerFill: string;
};

function Value({
  value,
  decimals = 2,
}: {
  value: number | null;
  decimals?: number;
}) {
  return (
    <td className="border border-black px-1 py-[1px] text-center whitespace-nowrap tabular">
      {formatNumber(value, { decimals })}
    </td>
  );
}

export function FinalReportZoneTable({
  zone,
  compact = false,
  zoneKey,
}: {
  zone: FinalReportZoneTableData;
  compact?: boolean;
  zoneKey?: string;
}) {
  const { locale } = useTranslation();
  const words = finalReportText(locale);
  const zoneName = finalZoneName(
    locale,
    zoneKey,
    locale === "mn" ? zone.labelMn : zone.labelEn,
  );
  const depths =
    zone.topM === null && zone.bottomM === null
      ? "-"
      : `${formatNumber(zone.topM, { decimals: 2 })} – ${formatNumber(
          zone.bottomM,
          { decimals: 2 },
        )} m`;

  return (
    <div className={`w-full min-w-0 ${compact ? "text-[8px]" : "text-[9px]"}`}>
      {/*
        The zone named above its table, as the Completion Instruction
        does it. A per-zone table has no room for Material, Depth and
        Thickness columns, and repeating them on every row would be
        noise.
      */}
      <div className="mb-[2px] flex min-w-0 items-baseline gap-1 text-[11px] leading-tight text-black">
        <span
          className="border border-black px-1 font-bold"
          style={{ background: zone.markerFill }}
        >
          {zone.marker}
        </span>

        <span className="min-w-0 font-bold break-words">{zoneName}</span>

        <span className="ml-auto shrink-0 whitespace-nowrap tabular text-[10px]">
          {depths} · {formatNumber(zone.thicknessM, { decimals: 2 })} m
        </span>
      </div>

      <table
        className="w-full table-fixed border-collapse text-[10px] leading-[1.5] text-black"
        style={{ background: zone.rowFill }}
      >
        <tbody>
          <tr>
            <td className="w-[38%] border border-black px-1 py-[1px]" />

            <td className="w-[21%] border border-black px-1 py-[1px] text-center text-[10px] font-bold">
              {words.theoretical}
            </td>

            <td className="w-[20%] border border-black px-1 py-[1px] text-center text-[10px] font-bold">
              {words.caliper}
            </td>

            <td className="w-[21%] border border-black px-1 py-[1px] text-center text-[10px] font-bold">
              {words.realised}
            </td>
          </tr>

          <tr>
            <td className="border border-black px-1 py-[1px] font-bold break-words">
              {words.volume}
            </td>
            <Value value={zone.theoreticalVolumeLitres} />
            <Value value={zone.caliperVolumeLitres} />
            <Value value={zone.realisedVolumeLitres} />
          </tr>

          <tr>
            <td className="border border-black px-1 py-[1px] font-bold break-words">
              {words.weight}
            </td>
            <Value value={zone.theoreticalWeightKg} />
            <Value value={zone.caliperWeightKg} />
            <Value value={zone.realisedWeightKg} />
          </tr>

          <tr>
            <td className="border border-black px-1 py-[1px] font-bold break-words">
              {words.bulkDensity}
            </td>

            {/*
              The workbook prints a slash on the theoretical side: the
              ratio only means something against a measured hole. The
              caliper side is the divisor, so it is a slash too.
            */}
            <td className="border border-black px-1 py-[1px] text-center">/</td>
            <td className="border border-black px-1 py-[1px] text-center">/</td>
            <Value value={zone.bulkDensity} />
          </tr>

          {zone.supplier && (
            <tr>
              <td
                colSpan={4}
                className="border border-black px-1 py-[1px] text-[8px] break-words"
              >
                {formatText(zone.supplier)}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
