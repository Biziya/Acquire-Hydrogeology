import { create } from "zustand";

import { fetchReferenceData } from "#shared/api/reference.api.ts";

import type {
  CasingEquipment,
  CompletionPhase,
  TubingSize,
  CasingLength,
  ClayPlugType,
  Client,
  CoordinateSystem,
  Department,
  Diameter,
  DrillholeType,
  DrillingDiameter,
  Employee,
  GravelSize,
  Project,
  ReferenceData,
  Rig,
  ScreenMaterial,
  ScreenSlot,
  SubContractor,
  Supplier,
  ThreadType,
} from "#shared/types/common.types.ts";

import { fetchProjects } from "#shared/api/project.api.ts";

const EMPTY_REFERENCE_DATA: ReferenceData = {
  tubingSizes: [],
  casingLengths: [],
  clients: [],
  subContractors: [],
  suppliers: [],
  employees: [],
  departments: [],
  rigs: [],
  screenMaterials: [],
  screenSlots: [],
  gravelSizes: [],
  clayPlugTypes: [],
  threadTypes: [],
  drillingDiameters: [],
  diameters: [],
  casingEquipments: [],
  coordinateSystems: [],
  holeTypes: [],
  completionPhases: [],
};

type ReferenceDataState = {
  clients: Client[];
  subcontractors: SubContractor[];
  suppliers: Supplier[];
  employees: Employee[];
  departments: Department[];
  rigs: Rig[];
  screenMaterials: ScreenMaterial[];
  screenSlots: ScreenSlot[];
  gravelSizes: GravelSize[];
  clayPlugTypes: ClayPlugType[];
  threadTypes: ThreadType[];
  drillingDiameters: DrillingDiameter[];
  diameters: Diameter[];
  casingEquipments: CasingEquipment[];
  coordinateSystems: CoordinateSystem[];
  holeTypes: DrillholeType[];
  completionPhases: CompletionPhase[];
  tubingSizes: TubingSize[];
  casingLengths: CasingLength[];

  projects: Project[];

  isReferenceLoading: boolean;
  referenceError: string | null;
  hasLoadedReference: boolean;

  isProjectsLoading: boolean;
  projectsError: string | null;

  loadReferenceData: (options?: { force?: boolean }) => Promise<void>;
  loadProjects: (options?: { force?: boolean }) => Promise<void>;
};

/**
 * Reference data is fetched once, as a single aggregate.
 *
 * This store previously held twelve independent loaders, each with its own
 * loading flag and error string, firing twelve parallel requests at endpoints
 * the backend never exposed. The API returns every list in one call, so one
 * request and one pair of flags covers it.
 */
export const useReferenceDataStore = create<ReferenceDataState>()(
  (set, get) => ({
    ...EMPTY_REFERENCE_DATA,
    // The store names this `subcontractors`; the API says `subContractors`.
    subcontractors: [],

    projects: [],

    isReferenceLoading: false,
    referenceError: null,
    hasLoadedReference: false,

    isProjectsLoading: false,
    projectsError: null,

    loadReferenceData: async (options) => {
      const { hasLoadedReference, isReferenceLoading } = get();

      // `hasLoadedReference` rather than a length check: a genuinely empty
      // database would otherwise re-request on every mount forever.
      if ((hasLoadedReference && !options?.force) || isReferenceLoading) {
        return;
      }

      set({ isReferenceLoading: true, referenceError: null });

      try {
        const data = await fetchReferenceData();

        set({
          clients: data.clients ?? [],
          subcontractors: data.subContractors ?? [],
          suppliers: data.suppliers ?? [],
          employees: data.employees ?? [],
          departments: data.departments ?? [],
          rigs: data.rigs ?? [],
          screenMaterials: data.screenMaterials ?? [],
          screenSlots: data.screenSlots ?? [],
          gravelSizes: data.gravelSizes ?? [],
          clayPlugTypes: data.clayPlugTypes ?? [],
          threadTypes: data.threadTypes ?? [],
          drillingDiameters: data.drillingDiameters ?? [],
          diameters: data.diameters ?? [],
          casingEquipments: data.casingEquipments ?? [],
          coordinateSystems: data.coordinateSystems ?? [],
          holeTypes: data.holeTypes ?? [],
          completionPhases: data.completionPhases ?? [],
          tubingSizes: data.tubingSizes ?? [],
          casingLengths: data.casingLengths ?? [],
          hasLoadedReference: true,
        });
      } catch (caughtError) {
        set({
          referenceError:
            caughtError instanceof Error
              ? caughtError.message
              : "Failed to load reference data.",
        });
      } finally {
        set({ isReferenceLoading: false });
      }
    },

    loadProjects: async (options) => {
      const { projects, isProjectsLoading } = get();

      if ((projects.length > 0 && !options?.force) || isProjectsLoading) {
        return;
      }

      set({ isProjectsLoading: true, projectsError: null });

      try {
        const data = await fetchProjects();

        set({ projects: data });
      } catch (caughtError) {
        set({
          projectsError:
            caughtError instanceof Error
              ? caughtError.message
              : "Failed to load projects.",
        });
      } finally {
        set({ isProjectsLoading: false });
      }
    },
  }),
);
