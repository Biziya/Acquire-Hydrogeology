import type { ReactNode } from "react";

/**
 * One section of the drillhole record.
 *
 * This used to be a card with a saturated header bar whose colour was
 * chosen per section: Client & Personnel orange, Drilling yellow,
 * Reaming green, Casing slate. Six sections, six colours, encoding
 * nothing — that is what made the page read as childish, and it also
 * meant real state (an error, an edit in progress) had no colour left
 * to use.
 *
 * Now every section looks the same and is distinguished the way a
 * specification sheet does it: a rule, a title, and the content.
 */

type GeneralInfoCardProps = {
  title: string;
  /** Optional one-line note under the title. */
  note?: string;
  /** Shown at the right of the section head, e.g. a unit hint. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function GeneralInfoCard({
  title,
  note,
  aside,
  children,
  className = "",
}: GeneralInfoCardProps) {
  return (
    <section
      className={`
        print-keep overflow-hidden rounded-lg border border-[var(--color-rule)]
        bg-[var(--color-sheet)]
        ${className}
      `}
    >
      {/*
        The 2px ink rule is the section marker. It reads as the ruled
        head of a paper form, and it is the same on every section, so
        the eye uses position rather than colour to navigate.
      */}
      <div className="border-t-2 border-[var(--color-ink)]" />

      <header className="flex items-baseline justify-between gap-3 px-4 pb-2 pt-3">
        <div className="min-w-0">
          <h2 className="truncate text-[13px] font-semibold leading-tight text-[var(--color-ink)]">
            {title}
          </h2>

          {note && (
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-ink-faint)]">
              {note}
            </p>
          )}
        </div>

        {aside && (
          <div className="shrink-0 text-[11px] text-[var(--color-ink-faint)]">
            {aside}
          </div>
        )}
      </header>

      <div className="border-t border-[var(--color-rule)]">{children}</div>
    </section>
  );
}
