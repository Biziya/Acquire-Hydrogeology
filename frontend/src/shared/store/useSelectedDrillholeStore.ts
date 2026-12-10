import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Drillhole, Project } from "#shared/types/common.types.ts";

import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";

type SelectedHoleState = {
  project: Project | null;
  hole: Drillhole | null;
  generalInfo: GeneralInfo | null;
  selectedHoleKey: string;

  setSelection: (
    project: Project,
    hole: Drillhole,
    generalInfo: GeneralInfo,
  ) => void;

  updateGeneralInfo: (generalInfo: GeneralInfo) => void;

  clearSelection: () => void;
};

export const useSelectedHoleStore = create<SelectedHoleState>()(
  persist(
    (set) => ({
      project: null,
      hole: null,
      generalInfo: null,
      selectedHoleKey: "",

      setSelection: (project, hole, generalInfo) =>
        set({
          project,
          hole,
          generalInfo,
          selectedHoleKey: `${project.projectId}::${hole.holeId}`,
        }),

      updateGeneralInfo: (generalInfo) =>
        set({
          generalInfo,
        }),

      clearSelection: () =>
        set({
          project: null,
          hole: null,
          generalInfo: null,
          selectedHoleKey: "",
        }),
    }),
    {
      name: "selected-drillhole-storage",
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);
