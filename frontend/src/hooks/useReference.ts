import { useEffect } from "react";

import { useReferenceDataStore } from "../store/useReferenceDataStore";

/**
 * Loads every lookup list plus the project tree, and exposes them to a page.
 *
 * Reference data arrives from the API as one aggregate, so there is a single
 * request behind all of these lists and therefore a single loading flag and a
 * single error. The per-entity aliases (`isClientsLoading`, `clientsError`,
 * ...) are kept because pages read them, but they all resolve to that one
 * state - there is no such thing as clients having loaded while rigs have not.
 */
export function useReference() {
  const clients = useReferenceDataStore((state) => state.clients);
  const subcontractors = useReferenceDataStore((state) => state.subcontractors);
  const suppliers = useReferenceDataStore((state) => state.suppliers);
  const employees = useReferenceDataStore((state) => state.employees);
  const departments = useReferenceDataStore((state) => state.departments);
  const rigs = useReferenceDataStore((state) => state.rigs);
  const screenMaterials = useReferenceDataStore(
    (state) => state.screenMaterials,
  );
  const screenSlots = useReferenceDataStore((state) => state.screenSlots);
  const gravelSizes = useReferenceDataStore((state) => state.gravelSizes);
  const clayPlugTypes = useReferenceDataStore((state) => state.clayPlugTypes);
  const threadTypes = useReferenceDataStore((state) => state.threadTypes);
  const drillingDiameters = useReferenceDataStore(
    (state) => state.drillingDiameters,
  );
  const diameters = useReferenceDataStore((state) => state.diameters);
  const casingEquipments = useReferenceDataStore(
    (state) => state.casingEquipments,
  );
  const coordinateSystems = useReferenceDataStore(
    (state) => state.coordinateSystems,
  );
  const holeTypes = useReferenceDataStore((state) => state.holeTypes);
  const completionPhases = useReferenceDataStore(
    (state) => state.completionPhases,
  );

  const tubingSizes = useReferenceDataStore((state) => state.tubingSizes);
  const casingLengths = useReferenceDataStore((state) => state.casingLengths);

  const projects = useReferenceDataStore((state) => state.projects);

  const isReferenceLoading = useReferenceDataStore(
    (state) => state.isReferenceLoading,
  );
  const referenceError = useReferenceDataStore((state) => state.referenceError);

  const isProjectsLoading = useReferenceDataStore(
    (state) => state.isProjectsLoading,
  );
  const projectsError = useReferenceDataStore((state) => state.projectsError);

  const loadReferenceData = useReferenceDataStore(
    (state) => state.loadReferenceData,
  );
  const loadProjects = useReferenceDataStore((state) => state.loadProjects);

  useEffect(() => {
    void loadReferenceData();
    void loadProjects();
  }, [loadReferenceData, loadProjects]);

  function reloadReferenceData() {
    void loadReferenceData({ force: true });
  }

  function reloadProjects() {
    void loadProjects({ force: true });
  }

  return {
    // Lists
    clients,
    subcontractors,
    suppliers,
    employees,
    departments,
    rigs,
    screenMaterials,
    screenSlots,
    gravelSizes,
    clayPlugTypes,
    threadTypes,
    drillingDiameters,
    diameters,
    casingEquipments,
    coordinateSystems,
    holeTypes,
    completionPhases,
    tubingSizes,
    casingLengths,
    projects,

    // State
    isReferenceLoading,
    referenceError,
    isProjectsLoading,
    projectsError,

    reloadReferenceData,
    reloadProjects,

    // ---------------------------------------------------------------------
    // Per-entity aliases. One request backs all of them; these exist so
    // pages written against the old twelve-endpoint store keep working.
    // ---------------------------------------------------------------------
    isClientsLoading: isReferenceLoading,
    isSubcontractorsLoading: isReferenceLoading,
    isSuppliersLoading: isReferenceLoading,
    isEmployeesLoading: isReferenceLoading,
    isRigsLoading: isReferenceLoading,
    isScreenMaterialsLoading: isReferenceLoading,
    isScreenSlotsLoading: isReferenceLoading,
    isGravelSizesLoading: isReferenceLoading,
    isClayPlugTypesLoading: isReferenceLoading,
    isThreadTypesLoading: isReferenceLoading,
    isDiametersLoading: isReferenceLoading,
    isCasingEquipmentsLoading: isReferenceLoading,

    clientsError: referenceError,
    subcontractorsError: referenceError,
    suppliersError: referenceError,
    employeesError: referenceError,
    rigsError: referenceError,
    screenMaterialsError: referenceError,
    screenMaterialError: referenceError,
    screenSlotsError: referenceError,
    gravelSizesError: referenceError,
    clayPlugTypesError: referenceError,
    threadTypesError: referenceError,
    diametersError: referenceError,
    casingEquipmentsError: referenceError,

    reloadClients: reloadReferenceData,
    reloadSubContractors: reloadReferenceData,
    reloadSuppliers: reloadReferenceData,
    reloadEmployees: reloadReferenceData,
    reloadRigs: reloadReferenceData,
    reloadScreenMaterials: reloadReferenceData,
    reloadScreenSlots: reloadReferenceData,
    reloadGravelSizes: reloadReferenceData,
    reloadClayPlugTypes: reloadReferenceData,
    reloadThreadTypes: reloadReferenceData,
    reloadDiameters: reloadReferenceData,
    reloadCasingEquipments: reloadReferenceData,
  };
}
