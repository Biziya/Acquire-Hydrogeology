// src/constants/referenceTables.ts
//
// The parts of the masterfile's 99_Reference_Tables sheet that are NOT
// in the database.
//
// Most of that sheet already exists as HG_REF_ tables and arrives
// through useReference. What is left is the engineering constants the
// workbook's formulas read directly — bag weights, bulk densities,
// pipe dimensions — and those had no home in the app at all. The
// completion volumes depend on them, so they are recorded here with
// the cell each came from, rather than being scattered as literals.
//
// None of this changes often, but when it does it changes in the
// workbook first. Keeping the provenance makes the two reconcilable.

/** One row of the drilling or reaming diameter table. */
export type DiameterRow = {
  inch: number | string;
  mm: number | string;
  litresPerMetre: number | string;
};

/** 99_Reference_Tables B4:D8 */
export const DRILLING_DIAMETERS: DiameterRow[] = [
  { inch: 4.75, mm: 120.65, litresPerMetre: 11.4325874971 },
  { inch: 6.75, mm: 171.45, litresPerMetre: 23.0868595164 },
  { inch: 8.5, mm: 215.9, litresPerMetre: 36.6096153648 },
  { inch: 12.25, mm: 311.15, litresPerMetre: 76.0377910821 },
];

/** 99_Reference_Tables B13:D17. "No Reaming" is a real option. */
export const REAMING_DIAMETERS: DiameterRow[] = [
  { inch: 4.5, mm: 114.3, litresPerMetre: 10.2608264517 },
  { inch: 6.75, mm: 171.45, litresPerMetre: 23.0868595164 },
  { inch: 8.5, mm: 215.9, litresPerMetre: 36.6096153648 },
  { inch: 12.25, mm: 311.15, litresPerMetre: 76.0377910821 },
  { inch: "No Reaming", mm: "No Reaming", litresPerMetre: "No Reaming" },
];

/** 99_Reference_Tables F2:J15 — core barrel and casing sizes. */
export const CORE_SIZES = [
  { size: "AQ", holeMm: 48, coreMm: 27, litresPerMetre: 1.8095573685 },
  { size: "BQ", holeMm: 60, coreMm: 36.5, litresPerMetre: 2.8274333882 },
  { size: "CHD76", holeMm: 75.7, coreMm: 85, litresPerMetre: 4.5007163214 },
  { size: "CHD101", holeMm: 101.3, coreMm: 47.6, litresPerMetre: 8.0595124794 },
  { size: "CHD134", holeMm: 134, coreMm: 63.5, litresPerMetre: 14.102609422 },
  { size: "NQ", holeMm: 75.7, coreMm: 63.5, litresPerMetre: 4.5007163214 },
  { size: "HQ", holeMm: 96, coreMm: 43.5, litresPerMetre: 7.2382294739 },
  { size: "PQ", holeMm: 122.6, coreMm: 85, litresPerMetre: 11.8051312985 },
];

/**
 * 99_Reference_Tables B20:G23 — what the completion volumes are
 * converted by. `kgPerM3` is the figure the Completion_Instru weight
 * formulas divide by (P16 = P15 * F21 / 1000), and `kgPerBag` is what
 * turns a weight into a bag count.
 */
export const FILLING_MATERIALS = [
  {
    nameEn: "Gel cement",
    nameMn: "Шингэн цемент",
    litresPerBag: null,
    kgPerBag: 50,
    litresPerBucket: null,
    kgPerM3: 450,
    placementMassKgPerL: null,
  },
  {
    nameEn: "Cement",
    nameMn: "Өтгөн цемент",
    litresPerBag: null,
    kgPerBag: 50,
    litresPerBucket: null,
    kgPerM3: 1176,
    placementMassKgPerL: null,
  },
  {
    nameEn: "Wetronit / Bentonite",
    nameMn: "Бентонит",
    litresPerBag: 20,
    kgPerBag: 25,
    litresPerBucket: 20,
    kgPerM3: 1250,
    placementMassKgPerL: 1.25,
  },
  {
    nameEn: "Gravel",
    nameMn: "Хайрга",
    litresPerBag: 18,
    kgPerBag: 25,
    litresPerBucket: 20,
    kgPerM3: 1388.8888888889,
    placementMassKgPerL: null,
  },
];

/**
 * 99_Reference_Tables J23. Completion_Instru!P31 divides the cement
 * weight by this to get the mixing water.
 */
export const WATER_CEMENT_RATIO = 2.0985;

/** 99_Reference_Tables B28:D33 — nominal, inside and outside diameters. */
export const TUBING_SIZES = [
  { dn: 80, insideMm: 77, outsideMm: 88 },
  { dn: 100, insideMm: 97, outsideMm: 113 },
  { dn: 125, insideMm: 124, outsideMm: 140 },
  { dn: 150, insideMm: 146, outsideMm: 165 },
  { dn: 175, insideMm: 172, outsideMm: 195 },
];

/** 99_Reference_Tables B37:D39 — screen material and its slot sizes. */
export const SCREEN_SLOTS = [
  { material: "SS", slotMm: 0.5, nameMn: "Төмөр шүүр" },
  { material: "PVC", slotMm: 0.75, nameMn: "PVC шүүр" },
  { material: "PVC", slotMm: 1.0, nameMn: "PVC шүүр" },
];

/** 99_Reference_Tables O52:P58 — the joint lengths each supplier ships. */
export const CASING_LENGTHS = [
  { supplier: "Stüwa", lengths: [1.0, 1.4, 2.0, 2.8, 5.7] },
  { supplier: "KNK", lengths: [1.0, 1.4, 2.0, 2.8, 5.73] },
];

/**
 * 99_Reference_Tables B43:C55. The productivity class is what the
 * invoice and the time analysis group the drilling hours by.
 */
export type PhaseProductivity = "Productive" | "Support" | "Non-Productive";

export const DRILLING_PHASES: { name: string; class: PhaseProductivity }[] = [
  { name: "Drilling", class: "Productive" },
  { name: "Mud preparation", class: "Support" },
  { name: "Standby driller", class: "Non-Productive" },
  { name: "Standby Orano", class: "Non-Productive" },
  { name: "Standby Weather", class: "Non-Productive" },
  { name: "Reaming", class: "Productive" },
  { name: "Circulation", class: "Support" },
  { name: "POOH", class: "Support" },
  { name: "Breakdown", class: "Non-Productive" },
  { name: "Maintenance", class: "Non-Productive" },
  { name: "RIH", class: "Support" },
  { name: "Adding rods", class: "Support" },
  { name: "Bit change", class: "Support" },
];

/** 99_Reference_Tables G53:M55 — who supplies what. */
export const EQUIPMENT_SUPPLIERS = [
  { equipment: "Casing", suppliers: ["Stüwa", "KNK"] },
  { equipment: "Screen", suppliers: ["Stüwa", "KNK"] },
  { equipment: "Centraliser", suppliers: ["Stüwa"] },
  { equipment: "Clay", suppliers: ["Stüwa"] },
  { equipment: "Gravel", suppliers: ["Stüwa", "China", "UB"] },
  { equipment: "Cement", suppliers: ["Ordgeo", "Acid resistant"] },
  { equipment: "Gel cement", suppliers: ["Ordgeo"] },
];

/** 99_Reference_Tables R53:R54 */
export const AIRLIFT_TYPES = ["Single column", "Double column"];

/** 99_Reference_Tables R20:U25 — hole type and the purposes each allows. */
export const HOLE_TYPE_PURPOSES = [
  { type: "Technology", purposes: ["Injector", "Producer"] },
  { type: "Hydrogeology", purposes: ["Water Supply", "Piezometer"] },
  { type: "Geotechnic", purposes: [] },
  { type: "Exploration", purposes: [] },
  { type: "Development", purposes: [] },
];
