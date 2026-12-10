import type { CompletionPhaseCategory } from "./logCompletion.types";

// Re-exported so callers can take the phase and its category from the
// same module as the rest of the reference data.
export type { CompletionPhaseCategory };

export type Id = string;

export type Unit = "m" | "mm" | "inch" | "kg" | "l" | "%" | string;

/**
 * Where a piece of casing equipment sits in the well.
 *
 * These are the names of the backend's `CasingCaseType` enum, which is
 * serialised as a string. Do not invent members: anything not in this list
 * will never arrive from the API.
 */
export type CasingCaseType =
  | "None"
  | "UpperCasing"
  | "Crossover"
  | "LowerCasing"
  | "Centraliser"
  | "Screen"
  | "BottomCap"
  | "HeadCap";

/** Names of the backend's `CasingCategory` enum. */
export type CasingEquipmentCategory =
  | "None"
  | "Casing"
  | "Screen"
  | "Centraliser"
  | "Crossover"
  | "BottomCap"
  | "HeadCap";

export type CasingCategory =
  | "UpperCasing"
  | "Crossover"
  | "LowerCasing"
  | "Screen"
  | "Centraliser"
  | "BottomCap"
  | "HeadCap";

export type FillingMaterialCategory =
  | "Clay"
  | "Gravel"
  | "Cement"
  | "GelCement";

export const PVC_CASING_LENGTH_OPTIONS = [1.0, 1.4, 2.0, 2.8, 5.73];
export const SCREEN_LENGTH_OPTIONS = [1.0, 1.4, 2.0, 2.8, 5.66];
export const BOTTOM_CAP_LENGTH_OPTIONS = [0.15];

/** A joint length as one supplier makes it, from HG_REF_CasingLength. */
export type CasingLength = {
  id: string;
  /** Free text on the table, matched against a supplier's name. */
  supplier: string;
  lengthM?: number | null;
  /** "casing", "screen" or "cap". */
  kind?: string | null;
  sortOrder?: number | null;
};

export type SelectOption = {
  label: string;
  value: string;
};

export type SectionColor =
  | "blue"
  | "peach"
  | "green"
  | "yellow"
  | "gray"
  | "white";

export type FormMode = "view" | "edit";

/**
 * A project, which is now nothing more than a code.
 *
 * There is no HG_Project table any more: the project list is the
 * distinct `Project` values in acQuire's collar view. So there is no
 * project name and no project date - the code is the name, and dates
 * belong to holes and to the sheets recorded against them.
 */
export type Project = {
  projectId: string;
  drillHoles?: Drillhole[];
};

/**
 * A drill hole, as the HG_DrillHole view reports it.
 *
 * That view is a projection of acQuire's DataExplorer_Collar, so these
 * are acQuire's columns rather than the app's own. Three consequences
 * worth knowing when reading this:
 *
 *   * There is no hole name. The hole is identified by its id alone,
 *     which is what the selector and every report already showed.
 *   * Hole type is free text in two columns - `holePurpose` and
 *     `subPurpose` - rather than a foreign key into HG_HoleType. The
 *     type filters read `holePurpose`.
 *   * The coordinates belong to the hole, which is where they always
 *     belonged; HG_CoordinateSystem no longer carries them.
 *
 * `projectId` is the view's `Project` column, aliased in the SELECT so
 * that the twenty-odd places that join a hole to its project did not
 * all have to be renamed for a column that means the same thing.
 */
export type Drillhole = {
  holeId: string;
  projectId: string;

  prospect: string | null;
  tenement: string | null;
  maxDepth: number | null;

  /*
   * Free text in the view (nvarchar), not dates. Parse before use and
   * expect to fail: what acQuire holds here is not guaranteed to be a
   * date at all.
   */
  startDate: string | null;
  endDate: string | null;

  grid: string;
  coordinateSet: string;

  x: number | null;
  y: number | null;
  z: number | null;

  /** The hole's type, e.g. "Technology". Free text. */
  holePurpose: string | null;
  /** What it is for, e.g. "Injector". Free text. */
  subPurpose: string | null;
  holeStatus: string | null;
};

export type DrillholeType = {
  id: string;
  name: string;
  purpose: string | null;
};

export type CoordinateSystem = {
  id: string;
  name: string;
  coordinateX?: string | null;
  coordinateY?: string | null;
  coordinateZ?: string | null;
};

export type KeyValuePair = {
  id: string;
  name: string;
};

/**
 * The API returns suppliers as plain id/name pairs. The category fields are
 * optional and currently never populated; code that filters on them must
 * treat "no categories" as "applies to everything" rather than as "matches
 * nothing", or every supplier dropdown comes up empty.
 */
export type Supplier = {
  id: string;
  name: string;
  supplyCasingMaterialCategory?: CasingCategory[];
  supplyFillingMaterialCategory?: FillingMaterialCategory[];
};

export type InstructionHeaderModel = {
  projectNo: string;
  wellNo?: string;
  x?: string;
  y?: string;
  z?: string;
  contractor?: string;
};

export type Diameter = {
  id: string;
  label: string;
  value: string;
  unit: "inch" | "mm" | string;
  type: "nominal" | "drilling" | string;
};

/** Bit sizes in imperial fractions, e.g. "12 1/4". */
export type DrillingDiameter = {
  id: string;
  /** Imperial label as drillers say it, e.g. "8 1/2". */
  diameter: string;
  /** The same size in millimetres; null on a row with no size. */
  diameterMm?: number | null;
  litresPerMetre?: number | null;
  /** Which dropdown it belongs in: drilling, reaming or both. */
  usage?: string | null;
};

export type Employee = {
  id: string;

  firstName?: string | null;
  lastName?: string | null;

  /**
   * The retired single-column name.
   *
   * HG_REF_Employee.Name is being dropped in favour of FirstName and
   * LastName. Kept optional so this works against an API sending
   * either shape; employeeName() prefers the two parts and falls back
   * to this. Remove once the column is gone.
   */
  name?: string | null;

  phone?: string | null;
  email?: string | null;

  departmentId?: string | null;
  position?: string | null;
};

export type CasingEquipment = {
  id: string;
  nameEn: string;
  nameMn: string;
  caseType: CasingCaseType;
  category: CasingEquipmentCategory;
};

/**
 * A step of the completion sequence, e.g. "Gravel" or "Logging Phase 1".
 *
 * Reference data rather than a union type: every total on the completion and
 * final report pages groups by phase, and the category is what lets those
 * pages compute "Total Curing" or "Total Geophysic" without hardcoding which
 * of the 25 phases belong to each group.
 */
export type CompletionPhase = {
  id: string;
  name: string;
  category: CompletionPhaseCategory;
  /** Bag weight for Filling phases, null otherwise. */
  kgPerBag: number | null;
  sortOrder: number;
};

export type Client = KeyValuePair;
export type Rig = KeyValuePair;
export type ThreadType = KeyValuePair;
/**
 * Materials a well screen can be made of - SS, PVC, acid resistant
 * steel - from HG_ScreenMaterial.
 *
 * There used to be a second list beside this one, `materials`, read
 * from HG_REF_Material. It was never displayed anywhere, and the
 * query that was meant to fill screenMaterials read HG_REF_Material
 * as well, so the screen material dropdown offered the casing list
 * while the foreign key demanded a screen material id. The two tables
 * happened to share ids for SS and PVC, which is the only reason that
 * saved at all. HG_REF_Material is gone and this is the one list.
 */
export type ScreenMaterial = KeyValuePair;
export type ScreenSlot = KeyValuePair;
export type ClayPlugType = KeyValuePair;
export type GravelSize = KeyValuePair;
export type SubContractor = KeyValuePair;
export type Department = KeyValuePair;

/**
 * Everything `/ReferenceData/GetAll` returns. Mirrors the backend
 * `ReferenceData` aggregate one for one.
 */
/**
 * A row of the tubing size table. The sheets look the outside diameter
 * up from the nominal DN, and every casing volume is computed from the
 * OD — DN 100 is OD 113, not 100.
 */
export type TubingSize = {
  id: string;
  nominalDn: number;
  insideMm: number | null;
  outsideMm: number | null;
  sortOrder: number;
};

export type ReferenceData = {
  clients: Client[];
  subContractors: SubContractor[];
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
};
