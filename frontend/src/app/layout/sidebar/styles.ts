// Sidebar class strings, built on the nav tokens in index.css. Kept in
// one place so every row, tooltip and flyout reads the same.

/** Section titles, and the title of a collapsed group's flyout. */
export const navSectionTitle = "text-nav-section font-bold uppercase tracking-[0.08em] text-nav-muted";

/** Readable but clearly inert: a color, never opacity, for text. */
export const navDisabled = "cursor-not-allowed font-medium text-nav-disabled";

/** Tooltips beside the rail. */
export const navTooltip =
  "pointer-events-none fixed z-50 whitespace-nowrap rounded-md border border-slate-800 bg-slate-900 px-3 py-2 shadow-lg shadow-black/30";
