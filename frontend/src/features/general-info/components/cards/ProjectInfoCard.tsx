import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { tubingFeedbackLabels } from "#shared/i18n/tubingFeedbackLabels.ts";
import {
  formatCoordinate,
  formatMeasurement,
  formatText,
} from "#shared/utils/format.ts";

/**
 * The record header: which hole this sheet describes, and where it is.
 *
 * This was the first of six identical panels, so the thing that
 * identifies the whole record was no more prominent than the list of
 * suppliers. It is now the page's hero — the hole and its position are
 * the most characteristic facts in a drilling record, and everything
 * below is a specification of that hole.
 *
 * It also fixes the formatting the testers flagged: X, Y and Z were
 * printed raw, so 421171.5 showed as "421171.5" rather than
 * "421,171.50" (TC-GEN-202).
 */

type ProjectInfoCardProps = {
  projectId: string;
  holeId: string;
  /** Read-only status from acQuire collar data; not an editable instruction field. */
  wellStatus: string | null;
  holeType: string;
  purpose: string;
  date: string;
  coordinateSystem: string;
  x: string;
  y: string;
  z: string;

  /**
   * The hole's final depth, from acQuire's collar MaxDepth column.
   *
   * A number rather than a pre-formatted string, unlike the
   * coordinates above: this one has to tell "0 m, at the surface"
   * apart from "acQuire has no depth for this hole", and a string
   * would have thrown that distinction away before it got here.
   */
  finalDepthM: number | null;

  isHoleTypesLoading: boolean;
};

function Fact({
  label,
  value,
  numeric = false,
  fallback = "—",
}: {
  label: string;
  value: string;
  numeric?: boolean;
  /**
   * Shown in place of the em dash when there is nothing to show. Worth
   * spelling out where the dash would be ambiguous: a blank final
   * depth means acQuire has not recorded one, which is a different
   * statement from a coordinate nobody has typed yet.
   */
  fallback?: string;
}) {
  const isEmpty = value === "-" || value === "";

  return (
    <div className="min-w-0">
      <dt className="text-[11px] leading-none text-[var(--color-ink-faint)]">
        {label}
      </dt>

      <dd
        className={`
          mt-1.5 truncate text-[13px] leading-none
          ${numeric ? "tabular" : ""}
          ${
            isEmpty
              ? "text-[var(--color-ink-faint)]"
              : "font-medium text-[var(--color-ink)]"
          }
        `}
      >
        {isEmpty ? fallback : value}
      </dd>
    </div>
  );
}

export function ProjectInfoCard({
  projectId,
  holeId,
  wellStatus,
  holeType,
  purpose,
  date,
  coordinateSystem,
  x,
  y,
  z,
  finalDepthM,
}: ProjectInfoCardProps) {
  const { t, locale } = useTranslation();
  return (
    <section className="print-keep overflow-hidden rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
      <div className="border-t-2 border-[var(--color-accent)]" />

      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-5 pb-4 pt-4">
        <div className="min-w-0">
          {/*
            The hole ID is the one piece of type allowed to be large.
            Everything else on the page sits at 11-13px, so this reads
            as the record's title without needing a colour or a box.
          */}
          <div className="mb-2 text-[11px] leading-none text-[var(--color-ink-faint)]">
            <span>{t("generalInfo.wellStatus")}</span>
            <span className="ml-2 font-semibold text-[var(--color-ink)]">
              {wellStatus?.trim() || t("generalInfo.notRecorded")}
            </span>
          </div>
          <h2 className="truncate text-[26px] font-semibold leading-none tracking-tight text-[var(--color-ink)]">
            {formatText(holeId)}
          </h2>

          <p className="mt-2 text-[12px] leading-none text-[var(--color-ink-muted)]">
            {formatText(projectId)}
            {holeType && holeType !== "-" && (
              <span className="text-[var(--color-ink-faint)]">
                {" / "}
                {holeType}
              </span>
            )}
          </p>
        </div>

        <dl className="flex flex-wrap items-end gap-x-7 gap-y-4">
          {/*
          Read-only, and here rather than on the Drilling / Coring card
          where it used to be typed. The depth is acQuire's: it comes
          from ACQMN01.dbo.DataExplorer_Collar's MaxDepth column, so it belongs with the other
          facts the view reports about the hole rather than among the
          fields the hydrogeologist fills in.

          "not recorded" rather than the em dash the coordinates use,
          because the two say different things here: nobody can type
          this one in, so a blank means acQuire has no depth for the
          hole, not that someone has yet to get to it.
        */}
          <Fact
            label={t("generalInfo.finalDrilledDepth")}
            value={formatMeasurement(finalDepthM, "m")}
            fallback="not recorded"
            numeric
          />
          <Fact label={t("ui.purpose")} value={formatText(purpose)} />
          {/*
            formatText, not formatDate: the caller has already decided
            how this reads. The hole's start date is nvarchar in the
            view and may hold "~2019", which formatDate turns into a
            dash - formatting it twice would throw that away again.
          */}
          <Fact label={tubingFeedbackLabels[locale].startDate} value={formatText(date)} numeric />
        </dl>
      </div>

      {/*
        The position strip. Coordinates belong together and read as one
        reading, so they share a band rather than sitting as three
        unrelated rows.
      */}
      <dl className="flex flex-wrap gap-x-10 gap-y-3 border-t border-[var(--color-rule)] bg-[var(--color-sheet-sunken)] px-5 py-3 print-plain">
        <Fact label={t("ui.coordinateSystem")} value={formatText(coordinateSystem)} />
        <Fact label="X" value={formatCoordinate(x)} numeric />
        <Fact label="Y" value={formatCoordinate(y)} numeric />
        <Fact label="Z" value={formatCoordinate(z)} numeric />
      </dl>
    </section>
  );
}
