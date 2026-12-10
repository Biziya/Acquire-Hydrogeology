import { create } from "zustand";

const COLLAPSED_KEY = "sidebarCollapsed";

/*
 * The collapsed rail is remembered between visits: unlike an open
 * folder, it is a preference about the whole screen. Storage can be
 * unavailable (private mode, blocked cookies), so both directions are
 * guarded and fall back to "expanded".
 */
function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

function writeCollapsed(value: boolean) {
  try {
    localStorage.setItem(COLLAPSED_KEY, value ? "1" : "0");
  } catch {
    // Not remembered; the rail still works for this visit.
  }
}

type LayoutState = {
  /** Desktop only: the rail is shrunk to its 72px icon column. */
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  /** Below 992px: the off-canvas drawer is open. */
  mobileOpen: boolean;
  setMobileOpen: (value: boolean) => void;
};

export const useLayoutStore = create<LayoutState>((set) => ({
  sidebarCollapsed: readCollapsed(),

  toggleSidebar: () =>
    set((state) => {
      const sidebarCollapsed = !state.sidebarCollapsed;
      writeCollapsed(sidebarCollapsed);
      return { sidebarCollapsed };
    }),

  mobileOpen: false,
  setMobileOpen: (mobileOpen) => set({ mobileOpen }),
}));
