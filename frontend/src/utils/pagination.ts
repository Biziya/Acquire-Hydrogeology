// src/utils/pagination.ts
//
// Paging, kept away from the pages that use it.
//
// The Summary and Import tables read six sheets per hole. Against a
// campaign of ten thousand holes that is sixty thousand requests to
// draw one screen, so neither page loads a hole it is not about to
// show. Paging is what makes "not about to show" mean something.
//
// Kept free of imports so it can be unit tested directly.

/** Page sizes offered. Deliberately modest at the top end. */
export const PAGE_SIZES = [25, 50, 100, 200] as const;

export const DEFAULT_PAGE_SIZE = 25;

/** How many pages a list of this length needs. Never fewer than one. */
export function pageCount(total: number, pageSize: number): number {
  if (pageSize <= 0) return 1;

  return Math.max(1, Math.ceil(total / pageSize));
}

/**
 * Holds a page number inside the range that exists.
 *
 * Narrowing a filter can leave the user on page 9 of a list that now
 * has two pages, which would otherwise show an empty table and no way
 * back short of reloading.
 */
export function clampPage(
  page: number,
  total: number,
  pageSize: number,
): number {
  const last = pageCount(total, pageSize);

  if (!Number.isFinite(page)) return 1;

  return Math.min(Math.max(Math.trunc(page), 1), last);
}

/** The slice of `items` on this page. */
export function pageOf<T>(
  items: readonly T[],
  page: number,
  pageSize: number,
): T[] {
  if (pageSize <= 0) return [...items];

  const safePage = clampPage(page, items.length, pageSize);
  const start = (safePage - 1) * pageSize;

  return items.slice(start, start + pageSize);
}

/** "26-50 of 1,284", or "Nothing to show" for an empty list. */
export function pageRangeLabel(
  total: number,
  page: number,
  pageSize: number,
  noun = "hole",
): string {
  if (total === 0) return "Nothing to show";

  const safePage = clampPage(page, total, pageSize);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, total);

  const plural = total === 1 ? noun : `${noun}s`;

  return `${start}-${end} of ${total.toLocaleString()} ${plural}`;
}
