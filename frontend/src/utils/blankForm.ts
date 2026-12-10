// Blank field-log printing uses A4 portrait pages at 96 CSS pixels/inch.
// The fixed-height page keeps the signature block at the bottom, while the
// injection rod and completion log tables run close to that block.

/** The two page-one tables deliberately have the same number of rows. */
export const BLANK_LOG_ROD_ROWS = 48;
export const BLANK_LOG_ENTRY_ROWS = 48;

/** Printed row height, including table borders (px). */
export const ROW_HEIGHT_PX = 18;

/** Reserved height for title, well header, dates, column headings and footer. */
export const FIXED_CHROME_PX = 259;

/** A4 paper size at 96 CSS px per inch, not available content after margins. */
export const A4_PORTRAIT_PRINTABLE_PX = 1123;
export const A4_LANDSCAPE_PRINTABLE_PX = 794;

export function fitsOnePage(
  rows: number,
  printableHeightPx: number,
  chromePx: number = FIXED_CHROME_PX,
  rowHeightPx: number = ROW_HEIGHT_PX,
): boolean {
  return rows >= 0 && chromePx + rows * rowHeightPx <= printableHeightPx;
}

export function maxRowsOnOnePage(
  printableHeightPx: number,
  chromePx: number = FIXED_CHROME_PX,
  rowHeightPx: number = ROW_HEIGHT_PX,
): number {
  const available = printableHeightPx - chromePx;
  return available <= 0 ? 0 : Math.floor(available / rowHeightPx);
}
