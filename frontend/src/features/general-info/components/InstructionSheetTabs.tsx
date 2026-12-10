import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";

import { ButtonLink } from "#shared/ui/Button.tsx";
import { visibleInstructionSheets } from "#shared/utils/reamingVisibility.ts";

/** The four sheets this record feeds, in the order the work happens. */
const INSTRUCTION_SHEETS = [
  { slug: "drilling-instruction", label: "Drilling" },
  { slug: "reaming-instruction", label: "Reaming" },
  { slug: "tubing-instruction", label: "Tubing" },
  { slug: "completion-instruction", label: "Completion" },
] as const;

const INSTRUCTION_TAB_COLORS: Record<
  (typeof INSTRUCTION_SHEETS)[number]["slug"],
  string
> = {
  "drilling-instruction": "!bg-blue-600 !text-white hover:!bg-blue-700",
  "reaming-instruction": "!bg-green-600 !text-white hover:!bg-green-700",
  "tubing-instruction": "!bg-cyan-600 !text-white hover:!bg-cyan-700",
  "completion-instruction": "!bg-slate-600 !text-white hover:!bg-slate-700",
};

type InstructionSheetTabsProps = {
  /** The stored record's reaming flag; decides whether Reaming is offered. */
  isReaming: boolean | null | undefined;
  holeId: string;
};

/** Links from the drillhole record to the instruction sheets it feeds. */
export function InstructionSheetTabs({
  isReaming,
  holeId,
}: InstructionSheetTabsProps) {
  const { t } = useTranslation();

  /*
   * An unreamed hole has no reaming sheet, so it gets no button to one.
   * The sheet itself now refuses to draw for such a hole; dropping the
   * button as well means the dead end is never offered in the first
   * place.
   *
   * Read from the stored record rather than from the in-progress edit:
   * the page behind the button reads the store too, so filtering on an
   * unsaved tick would offer a sheet that then says there is no
   * reaming - and hide one that is still there.
   */
  const instructionSheets = visibleInstructionSheets(
    INSTRUCTION_SHEETS,
    isReaming,
  );

  return (
    <nav
      aria-label={t("ui.instructionSheets")}
      className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] px-4 py-3 print:hidden"
    >
      <span className="mr-1 text-xs font-medium text-[var(--color-ink-muted)]">
        <LocalizedText messageKey="ui.instructionSheets" />
      </span>

      {instructionSheets.map((sheet) => (
        <ButtonLink
          key={sheet.slug}
          size="md"
          variant="quiet"
          className={`!text-base !font-bold ${INSTRUCTION_TAB_COLORS[sheet.slug]}`}
          to={`/${sheet.slug}/${holeId}`}
        >
          {sheet.label}
        </ButtonLink>
      ))}
    </nav>
  );
}
