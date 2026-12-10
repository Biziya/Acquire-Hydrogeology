import { useSyncExternalStore } from "react";

/** Whether a CSS media query currently matches, kept live on resize. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
  );
}

/**
 * The width at which the rail sits beside the page. Below it the rail
 * is an off-canvas drawer. Kept in step with the `min-[992px]:` classes
 * in AppLayout and Sidebar.
 */
export const DESKTOP_QUERY = "(min-width: 992px)";
