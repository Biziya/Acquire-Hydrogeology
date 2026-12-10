import { create } from "zustand";

type LayoutState = {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (value: boolean) => void;
};

export const useLayoutStore = create<LayoutState>((set) => ({
  sidebarCollapsed: false,

  toggleSidebar: () =>
    set((state) => ({
      sidebarCollapsed: !state.sidebarCollapsed,
    })),

  setSidebarCollapsed: (value) =>
    set({
      sidebarCollapsed: value,
    }),
}));
