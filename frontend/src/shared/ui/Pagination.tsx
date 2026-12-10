import { useTranslation } from "#shared/i18n/useTranslation.ts";
import {
  PAGE_SIZES,
  pageCount,
  pageRangeLabel,
} from "#shared/utils/pagination.ts";

/**
 * Page controls for the hole tables.
 *
 * First and last are offered as well as previous and next: on a list
 * of four hundred pages, getting back to the start otherwise means
 * four hundred clicks.
 */

type PaginationProps = {
  total: number;
  page: number;
  pageSize: number;
  onChangePage: (page: number) => void;
  onChangePageSize: (pageSize: number) => void;
  /** What is being counted, for the range label. */
  noun?: string;
  disabled?: boolean;
};

const BUTTON_CLASS = `
  h-8 min-w-8 rounded-md border border-[var(--color-rule)]
  bg-[var(--color-sheet)] px-2 text-[12px] text-[var(--color-ink)]
  hover:border-[var(--color-rule-strong)]
  disabled:cursor-not-allowed disabled:opacity-40
`;

export function Pagination({
  total,
  page,
  pageSize,
  onChangePage,
  onChangePageSize,
  noun = "hole",
  disabled = false,
}: PaginationProps) {
  const { t } = useTranslation();
  const last = pageCount(total, pageSize);

  const atFirst = page <= 1;
  const atLast = page >= last;

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 print:hidden">
      <span className="text-[11px] tabular text-[var(--color-ink-muted)]">
        {pageRangeLabel(total, page, pageSize, noun)}
      </span>

      <div className="flex items-center gap-1.5">
        <label className="mr-2 flex items-center gap-1.5 text-[11px] text-[var(--color-ink-muted)]">
          Per page
          <select
            value={pageSize}
            disabled={disabled}
            onChange={(event) => onChangePageSize(Number(event.target.value))}
            className="
              h-8 rounded-md border border-[var(--color-rule)]
              bg-[var(--color-sheet)] px-1.5 text-[12px]
              text-[var(--color-ink)]
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className={BUTTON_CLASS}
          disabled={disabled || atFirst}
          onClick={() => onChangePage(1)}
          aria-label={t("ui.firstPage")}
        >
          ««
        </button>

        <button
          type="button"
          className={BUTTON_CLASS}
          disabled={disabled || atFirst}
          onClick={() => onChangePage(page - 1)}
          aria-label={t("ui.previousPage")}
        >
          «
        </button>

        <span className="px-1 text-[11px] tabular text-[var(--color-ink-muted)]">
          {page} / {last}
        </span>

        <button
          type="button"
          className={BUTTON_CLASS}
          disabled={disabled || atLast}
          onClick={() => onChangePage(page + 1)}
          aria-label={t("ui.nextPage")}
        >
          »
        </button>

        <button
          type="button"
          className={BUTTON_CLASS}
          disabled={disabled || atLast}
          onClick={() => onChangePage(last)}
          aria-label={t("ui.lastPage")}
        >
          »»
        </button>
      </div>
    </div>
  );
}
