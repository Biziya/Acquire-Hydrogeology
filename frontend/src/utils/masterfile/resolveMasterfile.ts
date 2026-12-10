// src/utils/masterfile/resolveMasterfile.ts
//
// Turns parsed masterfile values into models the API will accept.
//
// The masterfile writes names - "Ordgeo LLC", "SS", "P18", "Stüwa" -
// and the database holds ids, so roughly thirty lookups stand between a
// file and a saved record. Every one of them can miss: a renamed
// product, a diacritic, a trailing space. Nothing here throws on a
// miss. It records the miss, leaves the field empty, and carries on, so
// the import screen can show the whole picture at once and the user
// decides whether it is good enough to save.
//
// Kept free of imports beyond types and the parser so it can be unit
// tested directly.

import { normaliseHoleId, type ParsedMasterfile } from "./parseMasterfile.ts";

import type {
  CompletionPhase,
  Drillhole,
  KeyValuePair,
  Project,
} from "#shared/types/common.types.ts";

import type { GeneralInfo } from "../../types/generalInfo.types.ts";
import type { TubingInstructionModel } from "../../types/tubingInstruction.types.ts";
import type { InputReportModel } from "../../types/inputReport.types.ts";
import type { LogCompletionModel } from "../../types/logCompletion.types.ts";
import type { CaliperLogModel } from "../../types/caliper.types.ts";

/** The version of the masterfile this importer was written against. */
export const SUPPORTED_VERSION = "8.1";

export type IssueSeverity = "blocker" | "warning" | "note";

export type ImportIssue = {
  /**
   * Stable identity for this lookup, used to key a correction.
   *
   * It names the field rather than the row, so a phase mistyped in
   * twelve log rows is corrected once and all twelve follow.
   */
  key: string;
  severity: IssueSeverity;
  /** Which sheet it came from, for grouping on screen. */
  sheet: string;
  /** The field as the user knows it. */
  field: string;
  /** What the workbook said, where there was a value. */
  value?: string;
  message: string;
  /**
   * What the user may pick instead. Present on every lookup that can
   * be corrected; absent on issues with nothing to choose from, such
   * as a missing sheet.
   */
  options?: NamedRow[];
  /** The id in effect now, whether matched or chosen. */
  resolvedId?: string;
  /** True once the user has chosen this value themselves. */
  corrected?: boolean;
};

/**
 * Corrections the user has made, keyed by `ImportIssue.key`.
 *
 * An empty string means "leave this field empty" - a deliberate
 * choice, distinct from never having answered.
 */
export type ImportOverrides = Record<string, string>;

export type ResolvedMasterfile = {
  holeId: string | null;
  project: Project | null;
  hole: Drillhole | null;

  generalInfo: GeneralInfo | null;
  tubing: TubingInstructionModel | null;
  caliper: CaliperLogModel | null;
  logCompletion: LogCompletionModel | null;
  inputReport: InputReportModel | null;

  issues: ImportIssue[];
  /** True when nothing blocks the import. Warnings do not block. */
  canImport: boolean;
};

/** Lower case, no diacritics, single spaces. */
export function normaliseName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s\u00a0]+/g, " ")
    .trim();
}

type NamedRow = { id: string; name: string };

/**
 * Finds a reference row by name.
 *
 * Exact first, then normalised, then a contains match in either
 * direction - the masterfile writes "Ordgeo LLC" where the reference
 * table may hold "Ordgeo", and "Stüwa" against "Stuwa". A contains
 * match that is ambiguous is treated as a miss rather than a guess.
 */
export function matchByName<T extends NamedRow>(
  rows: readonly T[],
  value: string | null | undefined,
): { row: T | null; exact: boolean } {
  if (!value) return { row: null, exact: true };

  const exact = rows.find((row) => row.name === value);
  if (exact) return { row: exact, exact: true };

  const needle = normaliseName(value);

  const normalised = rows.filter((row) => normaliseName(row.name) === needle);
  if (normalised.length === 1) return { row: normalised[0], exact: true };

  /*
   * A near match has to be a whole-word PREFIX, not any substring.
   * "Ordgeo LLC" against "Ordgeo" is a company that gained a suffix;
   * "Gel Cement" against "Cement" is a different material, and a plain
   * contains test accepted it - which is how gel cement would have been
   * imported as ordinary cement.
   */
  const isPrefixAtWordBoundary = (longer: string, shorter: string) =>
    longer.startsWith(shorter) &&
    (longer.length === shorter.length || longer[shorter.length] === " ");

  const near = rows.filter((row) => {
    const name = normaliseName(row.name);

    return (
      isPrefixAtWordBoundary(needle, name) ||
      isPrefixAtWordBoundary(name, needle)
    );
  });

  // One candidate is a rename; several is a guess, which is worse than
  // telling the user we could not tell.
  if (near.length === 1) return { row: near[0], exact: false };

  return { row: null, exact: false };
}

export type MasterfileReference = {
  clients: KeyValuePair[];
  subContractors: KeyValuePair[];
  suppliers: KeyValuePair[];
  employees: KeyValuePair[];
  rigs: KeyValuePair[];
  screenMaterials: KeyValuePair[];
  gravelSizes: KeyValuePair[];
  clayPlugTypes: KeyValuePair[];
  threadTypes: KeyValuePair[];
  diameters: { id: string; value: string; unit?: string; type?: string }[];
  casingEquipments: { id: string; nameEn: string; category?: string }[];
  completionPhases: CompletionPhase[];
};

/** Collects issues while resolving, so one pass reports everything. */
class IssueLog {
  readonly issues: ImportIssue[] = [];

  private readonly seen = new Set<string>();

  private readonly overrides: ImportOverrides;

  constructor(overrides: ImportOverrides = {}) {
    this.overrides = overrides;
  }

  add(issue: ImportIssue) {
    this.issues.push(issue);
  }

  /**
   * Resolves one name to an id, recording what happened.
   *
   * A miss is a warning, a near match a note, and a value the user has
   * picked themselves is reported too - so the review always shows the
   * whole set of decisions rather than hiding the ones already dealt
   * with and leaving the list looking shorter than the work done.
   *
   * The same key may be looked up more than once (a phase used in
   * several log rows); only the first records an issue, and the rest
   * reuse the answer.
   */
  lookup<T extends NamedRow>(
    rows: readonly T[],
    value: string | null | undefined,
    { sheet, field, key }: { sheet: string; field: string; key: string },
  ): string | undefined {
    if (!value) return undefined;

    const override = this.overrides[key];

    const report = (issue: ImportIssue) => {
      if (this.seen.has(key)) return;

      this.seen.add(key);
      this.add(issue);
    };

    if (override !== undefined) {
      const chosen = rows.find((row) => row.id === override);

      report({
        key,
        severity: "note",
        sheet,
        field,
        value,
        options: rows.map((row) => ({ id: row.id, name: row.name })),
        resolvedId: chosen?.id,
        corrected: true,
        message: chosen
          ? `"${value}" set to "${chosen.name}".`
          : `"${value}" left empty on purpose.`,
      });

      // An override of "" is the user saying to leave it empty.
      return chosen?.id;
    }

    const { row, exact } = matchByName(rows, value);

    if (!row) {
      report({
        key,
        severity: "warning",
        sheet,
        field,
        value,
        options: rows.map((row) => ({ id: row.id, name: row.name })),
        message: `"${value}" is not in the reference tables. Pick the right one, or leave it empty.`,
      });

      return undefined;
    }

    if (!exact) {
      report({
        key,
        severity: "note",
        sheet,
        field,
        value,
        options: rows.map((row) => ({ id: row.id, name: row.name })),
        resolvedId: row.id,
        message: `Matched "${value}" to "${row.name}". Check this is right.`,
      });
    }

    return row.id;
  }
}

/**
 * The name behind a resolved id.
 *
 * A few General Info columns store the product name rather than its
 * id, because that is what the sheet's own dropdowns write. Resolving
 * to an id and then back to a name keeps the matching and the
 * correction list working while storing what the app expects.
 */
function nameOf(
  rows: readonly NamedRow[],
  id: string | undefined,
): string | undefined {
  if (!id) return undefined;

  return rows.find((row) => row.id === id)?.name;
}

function toKeyValue(
  rows: readonly { id: string; name: string }[],
): KeyValuePair[] {
  return rows as KeyValuePair[];
}

/**
 * How far two depths may differ before it is worth saying so.
 *
 * Every depth in this database is DECIMAL(9,3), so a millimetre is the
 * finest distinction it can hold. Excel hands back the odd
 * 165.99999999999997 and nobody wants an issue raised for that.
 */
const DEPTH_TOLERANCE_M = 0.001;

/** What the view's depth and the workbook's own depth say together. */
export type FinalDepthVerdict =
  | { kind: "no-view-depth" }
  | { kind: "disagrees"; viewDepth: number; masterfileDepth: number }
  | { kind: "agrees" };

/**
 * Compares the hole's depth as acQuire reports it against the Final
 * Depth Instruction written in the workbook.
 *
 * The view is the authority now - `GeneralInfo.finalDepthInstruction`
 * is being retired - so a hole the view has no depth for cannot be
 * imported at all, and a workbook that disagrees with the view is
 * worth a look while somebody is sitting in front of the importer.
 * This is migration tooling for years of old spreadsheets, and a
 * disagreement is the kind of thing nobody will ever come back to.
 *
 * Null and undefined are absent, never 0: a hole planned to ground
 * level is a different statement from a hole with no planned depth,
 * and the whole point of the blocker is to catch the second one.
 */
export function compareFinalDepth(
  viewDepth: number | null | undefined,
  masterfileDepth: number | null | undefined,
): FinalDepthVerdict {
  if (viewDepth === null || viewDepth === undefined) {
    return { kind: "no-view-depth" };
  }

  // Nothing to disagree with: plenty of old workbooks leave it blank.
  if (masterfileDepth === null || masterfileDepth === undefined) {
    return { kind: "agrees" };
  }

  if (Math.abs(viewDepth - masterfileDepth) <= DEPTH_TOLERANCE_M) {
    return { kind: "agrees" };
  }

  return { kind: "disagrees", viewDepth, masterfileDepth };
}

/**
 * Resolves a parsed masterfile against the database's own lists.
 *
 * `holes` is every drillhole the app knows about, which is how the hole
 * itself is matched. A hole the database has never heard of is a
 * blocker rather than a warning: the API cannot create one, so there is
 * nothing to attach the sheets to.
 */
export function resolveMasterfile(
  parsed: ParsedMasterfile,
  reference: MasterfileReference,
  projects: Project[],
  overrides: ImportOverrides = {},
): ResolvedMasterfile {
  /*
   * Resolution is pure and cheap, so a correction simply re-runs the
   * whole thing rather than patching a model in place. The models and
   * the issue list can then never disagree about what was chosen.
   */
  const log = new IssueLog(overrides);

  /* ---------------- version ---------------- */

  if (parsed.version && !parsed.version.includes(SUPPORTED_VERSION)) {
    log.add({
      key: "version",
      severity: "note",
      sheet: "General_Info",
      field: "Version",
      value: parsed.version,
      message: `This importer was written for masterfile version ${SUPPORTED_VERSION}. Check the imported values carefully.`,
    });
  }

  for (const missing of parsed.sheetsMissing) {
    log.add({
      key: `sheet.${missing}`,
      severity: "warning",
      sheet: missing,
      field: "Sheet",
      message:
        "This sheet is not in the workbook, so nothing was read from it.",
    });
  }

  /* ---------------- the hole ---------------- */

  const holeId = parsed.holeId;

  let project: Project | null = null;
  let hole: Drillhole | null = null;

  if (!holeId) {
    log.add({
      key: "hole",
      severity: "blocker",
      sheet: "General_Info",
      field: "Hole ID",
      message:
        "The workbook does not name a hole, so there is nothing to import into.",
    });
  } else {
    for (const candidate of projects) {
      const match = (candidate.drillHoles ?? []).find(
        (item) => normaliseHoleId(item.holeId) === holeId,
      );

      if (match) {
        project = candidate;
        hole = match;
        break;
      }
    }

    if (!hole) {
      log.add({
        key: "hole",
        severity: "blocker",
        sheet: "General_Info",
        field: "Hole ID",
        value: parsed.generalInfo?.holeId ?? holeId,
        message: `No drillhole called "${holeId}" exists. Create the hole before importing its masterfile.`,
      });
    }
  }

  /*
   * The hole's final depth comes from acQuire's collar MaxDepth now, so
   * a collar acQuire has no depth for is as unimportable as one that
   * does not exist: every sheet downstream - the gravel pack's bottom,
   * the Summary's Project Depth - reads that column, and the workbook
   * no longer has a column to stand in for it.
   *
   * Only asked once a hole has actually matched. Piling a second
   * blocker onto a hole that does not exist says nothing useful.
   */
  if (hole) {
    const verdict = compareFinalDepth(
      hole.maxDepth,
      parsed.generalInfo?.finalDepthInstruction,
    );

    if (verdict.kind === "no-view-depth") {
      log.add({
        key: "hole.maxDepth",
        severity: "blocker",
        sheet: "General_Info",
        field: "Final Depth",
        message: `The drillhole "${hole.holeId}" has no final depth recorded against it. Set MaxDepth on the collar in acQuire before importing its masterfile.`,
      });
    }

    if (verdict.kind === "disagrees") {
      log.add({
        key: "hole.maxDepth",
        severity: "warning",
        sheet: "General_Info",
        field: "Final Depth",
        value: String(verdict.masterfileDepth),
        message: `This workbook's Final Depth Instruction is ${verdict.masterfileDepth} m, but the drillhole's recorded final depth is ${verdict.viewDepth} m. The hole's own depth is the one that will be used.`,
      });
    }
  }

  const drillHoleId = hole?.holeId ?? "";

  /* ---------------- general info ---------------- */

  const source = parsed.generalInfo;

  const generalInfo: GeneralInfo | null =
    source && hole && project
      ? {
          id: "",
          projectId: project.projectId,
          drillHoleId,

          clientId: log.lookup(reference.clients, source.client, {
            sheet: "General_Info",
            field: "Client",
            key: "generalInfo.client",
          }),
          subContractorId: log.lookup(
            reference.subContractors,
            source.subcontractor,
            {
              sheet: "General_Info",
              field: "Drilling subcontractor",
              key: "generalInfo.drilling-subcontractor",
            },
          ),
          hydrogeologistId: log.lookup(
            reference.employees,
            source.hydrogeologist,
            {
              sheet: "General_Info",
              field: "Hydrogeologist",
              key: "generalInfo.hydrogeologist",
            },
          ),
          supervisorId: log.lookup(reference.employees, source.supervisor, {
            sheet: "General_Info",
            field: "Supervisor",
            key: "generalInfo.supervisor",
          }),
          rigId: log.lookup(reference.rigs, source.rig, {
            sheet: "General_Info",
            field: "Rig",
            key: "generalInfo.rig",
          }),

          finalDepthInstruction: source.finalDepthInstruction ?? undefined,

          diameterId: resolveDiameter(
            log,
            reference,
            source.diameter === null ? null : String(source.diameter),
            "Diameter",
          ),

          isCoring: source.isCoring ?? undefined,
          topCoringDepth: source.topCoringDepth ?? undefined,
          bottomCoringDepth: source.bottomCoringDepth ?? undefined,

          /*
           * The masterfile has no reaming flag; it writes "No Reaming"
           * in the diameter cell instead. A hole is taken as reamed
           * when it names a diameter that is not that, or gives a
           * depth.
           */
          isReaming:
            (source.reamingDiameter !== null &&
              !normaliseName(source.reamingDiameter).startsWith("no ")) ||
            (source.reamingDepthInstruction ?? 0) > 0,

          reamingDepthInstruction: source.reamingDepthInstruction ?? undefined,
          reamingDiameterId: resolveDiameter(
            log,
            reference,
            source.reamingDiameter,
            "Reaming Diameter",
          ),

          nominalDiameterUpperCasing:
            source.nominalDiameterUpperCasing ?? undefined,
          isCrossoverReducer: source.isCrossoverReducer ?? undefined,
          nominalDiameterLowerCasing:
            source.nominalDiameterLowerCasing ?? undefined,

          numberOfCentraliser: source.centralizerCount ?? undefined,

          threadType: log.lookup(reference.threadTypes, source.threadType, {
            sheet: "General_Info",
            field: "Thread type",
            key: "generalInfo.thread-type",
          }),

          screenMaterialId: log.lookup(
            reference.screenMaterials,
            source.screenMaterial,
            {
              sheet: "General_Info",
              field: "Screen Material",
              key: "generalInfo.screen-material",
            },
          ),
          screenSlot: source.screenSlot ?? undefined,

          /*
           * ClayPlugType stores the product NAME, not an id - the
           * Materials card writes `selectedClayPlugType.name`. Writing
           * an id here left the dropdown blank on every imported hole,
           * because nothing in the list matched it.
           */
          clayPlugType: nameOf(
            reference.clayPlugTypes,
            log.lookup(reference.clayPlugTypes, source.clayPlugType, {
              sheet: "General_Info",
              field: "Clay plug type",
              key: "generalInfo.clay-plug-type",
            }),
          ),
          gravelSizeId: log.lookup(reference.gravelSizes, source.gravelSize, {
            sheet: "General_Info",
            field: "Gravel Size",
            key: "generalInfo.gravel-size",
          }),

          upperCasingSupplierId: log.lookup(
            reference.suppliers,
            source.supplierUpperCasing,
            {
              sheet: "General_Info",
              field: "Supplier Upper Casing",
              key: "generalInfo.supplier-upper-casing",
            },
          ),
          crossoverSupplierId: log.lookup(
            reference.suppliers,
            source.supplierCrossover,
            {
              sheet: "General_Info",
              field: "Supplier Crossover",
              key: "generalInfo.supplier-crossover",
            },
          ),
          lowerCasingSupplierId: log.lookup(
            reference.suppliers,
            source.supplierLowerCasing,
            {
              sheet: "General_Info",
              field: "Supplier Lower Casing",
              key: "generalInfo.supplier-lower-casing",
            },
          ),
          centraliserSupplierId: log.lookup(
            reference.suppliers,
            source.supplierCentraliser,
            {
              sheet: "General_Info",
              field: "Supplier Centraliser",
              key: "generalInfo.supplier-centraliser",
            },
          ),
          screenSupplierId: log.lookup(
            reference.suppliers,
            source.supplierScreen,
            {
              sheet: "General_Info",
              field: "Supplier Screen",
              key: "generalInfo.supplier-screen",
            },
          ),
          claySupplierId: log.lookup(reference.suppliers, source.supplierClay, {
            sheet: "General_Info",
            field: "Supplier Clay",
            key: "generalInfo.supplier-clay",
          }),
          gravelSupplierId: log.lookup(
            reference.suppliers,
            source.supplierGravel,
            {
              sheet: "General_Info",
              field: "Supplier Gravel",
              key: "generalInfo.supplier-gravel",
            },
          ),
          cemenetSupplierId: log.lookup(
            reference.suppliers,
            source.supplierCement,
            {
              sheet: "General_Info",
              field: "Supplier Cement",
              key: "generalInfo.supplier-cement",
            },
          ),
          gelCementSupplierId: log.lookup(
            reference.suppliers,
            source.supplierGelCement,
            {
              sheet: "General_Info",
              field: "Supplier Gel Cement",
              key: "generalInfo.supplier-gel-cement",
            },
          ),
        }
      : null;

  /* ---------------- tubing ---------------- */

  const screenEquipment = reference.casingEquipments.find(
    (item) => (item.category ?? "").toLowerCase() === "screen",
  );

  const casingEquipment = reference.casingEquipments.find(
    (item) => (item.category ?? "").toLowerCase() === "casing",
  );

  const bottomCapEquipment = reference.casingEquipments.find(
    (item) => (item.category ?? "").toLowerCase() === "bottomcap",
  );

  if (parsed.tubing && parsed.tubing.intervals.length > 0) {
    if (!screenEquipment || !casingEquipment) {
      log.add({
        key: "tubing.tubeType",
        severity: "warning",
        sheet: "Tubing_Instru",
        field: "Tube type",
        message:
          "The casing equipment reference list has no screen or casing entry, so the joints will import without a type.",
      });
    }
  }

  const tubing: TubingInstructionModel | null =
    parsed.tubing && hole
      ? {
          id: "",
          drillHoleId,
          description: "",
          diameterDn: parsed.tubing.diameterDn,
          diameterOd: parsed.tubing.diameterOd,
          temperatureControl: null,
          screenMaterial: source?.screenMaterial ?? null,
          centralizerCount: source?.centralizerCount ?? null,
          groundLevelDepth: 0,
          tubingTopDepth: 0,
          tubingBottomDepth: null,
          screenTopDepth: null,
          screenBottomDepth: null,
          gravelTopDepth: null,
          gravelBottomDepth: null,
          totalDepth: source?.finalDepthInstruction ?? null,
          waterLevelDepth: null,
          createdDate: new Date().toISOString(),
          intervals: parsed.tubing.intervals.map((interval) => ({
            id: "",
            drillHoleId,
            sequence: interval.sequence,
            length: interval.length,
            diameter: interval.diameter ?? parsed.tubing?.diameterDn ?? null,
            totalLength: interval.totalLength,
            tubeTypeId: interval.isScreen
              ? (screenEquipment?.id ?? null)
              : interval.sequence === 1
                ? (bottomCapEquipment?.id ?? casingEquipment?.id ?? null)
                : (casingEquipment?.id ?? null),
            hasCentralizer: false,
          })),
        }
      : null;

  /* ---------------- caliper ---------------- */

  /*
   * The masterfile's caliper starts above ground - this file's first
   * row is at -0.1 m - because the sheet wants a step before the
   * collar to compute the first volume against. The database holds
   * depths from ground level down and rejects anything negative, so
   * those rows are dropped rather than clamped: clamping -0.1 to 0
   * would collide with the real 0 m reading, which is unique per log.
   *
   * The deepest dropped row is worth a tenth of a metre of borehole,
   * so the hole volume is unchanged for any practical purpose - but it
   * is said out loud rather than done quietly.
   */
  const aboveGround =
    parsed.caliper?.readings.filter((reading) => reading.depth < 0) ?? [];

  const caliperReadings =
    parsed.caliper?.readings.filter((reading) => reading.depth >= 0) ?? [];

  if (aboveGround.length > 0) {
    log.add({
      key: "caliper.aboveGround",
      severity: "note",
      sheet: "Caliper",
      field: "Readings above ground",
      value: `${aboveGround.length}`,
      message: `${
        aboveGround.length === 1
          ? "1 reading above ground level was"
          : `${aboveGround.length} readings above ground level were`
      } left out (down to ${Math.min(
        ...aboveGround.map((reading) => reading.depth),
      )} m). Depths are stored from ground level down.`,
    });
  }

  const caliper: CaliperLogModel | null =
    parsed.caliper && caliperReadings.length > 0 && hole
      ? {
          id: "",
          drillHoleId,
          fileName: null,
          wellName: holeId,
          company: source?.subcontractor ?? null,
          field: null,
          lasDate: null,
          caliperCurve: "CAL",
          nullValue: null,
          /*
           * The bit shows up as the shallowest reading, which is
           * drilled to gauge before anything washes out. Taken after
           * the above-ground rows have gone, so it is a depth the
           * database will also hold.
           */
          bitDiameterMm:
            caliperReadings.find((reading) => reading.caliper !== null)
              ?.caliper ?? null,
          finalDepthM:
            caliperReadings[caliperReadings.length - 1]?.depth ?? null,
          casingVolumeL: parsed.caliper.casingVolumeL,
          importedDate: new Date().toISOString(),
          readings: caliperReadings.map((reading, index) => ({
            id: "",
            caliperLogId: "",
            depth: reading.depth,
            caliper: reading.caliper,
            importedCaliper: reading.caliper,
            isFilled: false,
            isEdited: false,
            // The shallowest row is the seed: it carries no step of its
            // own and exists to give the next reading a previous depth.
            isSeed: index === 0,
          })),
        }
      : null;

  /* ---------------- completion log ---------------- */

  const logCompletion: LogCompletionModel | null =
    parsed.logCompletion && hole
      ? {
          id: "",
          drillHoleId,
          startDateTime: parsed.logCompletion.startDateTime,
          endDateTime: null,
          rods: parsed.logCompletion.rods.map((rod) => ({
            id: "",
            logCompletionId: "",
            sequence: rod.sequence,
            length: rod.length,
            totalLength: rod.totalLength,
          })),
          entries: parsed.logCompletion.entries.map((entry) => ({
            id: "",
            logCompletionId: "",
            sequence: entry.sequence,
            fromDateTime: entry.fromDateTime,
            depthBottom: entry.depthBottom,
            depthTop: entry.depthTop,
            /*
             * Keyed by the phase name, not the row: a phase the
             * reference list does not have appears once in the review
             * however many rows use it, and correcting it fixes them
             * all at once.
             */
            phaseId:
              log.lookup(toKeyValue(reference.completionPhases), entry.phase, {
                sheet: "Log_Completion",
                field: `Phase "${entry.phase}"`,
                key: `logPhase.${normaliseName(entry.phase ?? "")}`,
              }) ?? null,
            bags: entry.bags,
            weightKg: entry.weightKg,
            comment: entry.comment,
          })),
        }
      : null;

  /* ---------------- input report ---------------- */

  const inputReport: InputReportModel | null =
    parsed.inputReport && hole
      ? {
          id: "",
          drillHoleId,
          cementPlugTopM: parsed.inputReport.cementPlugTopM,
          clayPlugTopM: parsed.inputReport.clayPlugTopM,
          gravelTopM: parsed.inputReport.gravelTopM,
          topScreenRealisedM: parsed.inputReport.topScreenRealisedM,
          bottomScreenRealisedM: parsed.inputReport.bottomScreenRealisedM,
          drillingStartDateTime: parsed.inputReport.drillingStartDateTime,
          drillingEndDateTime: parsed.inputReport.drillingEndDateTime,
          finalDepthM: parsed.inputReport.finalDepthM,
          cementPlugDensity: parsed.inputReport.cementPlugDensity,
          gelCementDensity: parsed.inputReport.gelCementDensity,
          headCementDensity: parsed.inputReport.headCementDensity,
          circulationVolumeM3: parsed.inputReport.circulationVolumeM3,
          waterQualityAfterCirculation:
            parsed.inputReport.waterQualityAfterCirculation,
          refusalOrPenaltyCriteria: false,
          penaltyLateDailyReport: false,
          refusalPoorSetting: false,
          supplyOfCementTon: null,
          acceptanceDate: null,
          deviationScreenM: parsed.inputReport.deviationScreenM,
          loggingPhase4Date: parsed.inputReport.loggingPhase4Date,
          loggingPhase4Spr: parsed.inputReport.loggingPhase4Spr,
          loggingPhase4Dll3: parsed.inputReport.loggingPhase4Dll3,
          developments: parsed.inputReport.developments.map((run) => ({
            id: "",
            inputReportId: "",
            ...run,
            // This Masterfile format has no verified temperature column.
            // Preserve the new InputReportDevelopment contract without
            // inventing an observation.
            temperatureC: null,
          })),
          additionalWork: [],
        }
      : null;

  /*
   * The completion instruction is drawn rather than tabulated - the
   * zones are depths scattered down a drawing column - so it is not
   * read yet. Said plainly, because a silently skipped sheet looks like
   * a hole with no completion planned.
   */
  log.add({
    key: "completion.fillingMaterials",
    severity: "note",
    sheet: "Completion_Instru",
    field: "Filling materials",
    message:
      "This sheet is laid out as a drawing rather than a table, so its filling zones are not imported yet. Enter them on the Completion Instruction page.",
  });

  return {
    holeId,
    project,
    hole,
    generalInfo,
    tubing,
    caliper,
    logCompletion,
    inputReport,
    issues: log.issues,
    canImport: !log.issues.some((issue) => issue.severity === "blocker"),
  };
}

/** Diameters are matched on their value, not a name. */
function resolveDiameter(
  log: IssueLog,
  reference: MasterfileReference,
  value: string | null,
  field: string,
): string | undefined {
  if (!value) return undefined;

  // "No Reaming" is the sheet's way of saying there was none.
  if (normaliseName(value).startsWith("no ")) return undefined;

  const rows = reference.diameters.map((item) => ({
    id: item.id,
    name: item.value,
  }));

  return log.lookup(rows, value, {
    sheet: "General_Info",
    field,
    key: `generalInfo.${normaliseName(field).replace(/ /g, "-")}`,
  });
}
