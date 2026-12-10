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

import type { ParsedMasterfile } from "./parseMasterfile.ts";

import type { Project } from "#shared/types/common.types.ts";

import { IssueLog } from "./resolve/issueLog.ts";
import { resolveHole } from "./resolve/resolveHole.ts";
import { resolveGeneralInfo } from "./resolve/resolveGeneralInfo.ts";
import {
  resolveCaliper,
  resolveInputReport,
  resolveLogCompletion,
  resolveTubing,
} from "./resolve/resolveSheets.ts";
import type {
  ImportOverrides,
  MasterfileReference,
  ResolvedMasterfile,
} from "./resolve/types.ts";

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

  const { holeId, project, hole } = resolveHole(log, parsed, projects);

  const drillHoleId = hole?.holeId ?? "";

  /* ---------------- general info ---------------- */

  const source = parsed.generalInfo;

  const generalInfo = resolveGeneralInfo(
    log,
    reference,
    source,
    project,
    hole,
    drillHoleId,
  );

  /* ---------------- tubing ---------------- */

  const tubing = resolveTubing(
    log,
    reference,
    parsed,
    source,
    hole,
    drillHoleId,
  );

  /* ---------------- caliper ---------------- */

  const caliper = resolveCaliper(
    log,
    parsed,
    source,
    hole,
    holeId,
    drillHoleId,
  );

  /* ---------------- completion log ---------------- */

  const logCompletion = resolveLogCompletion(
    log,
    reference,
    parsed,
    hole,
    drillHoleId,
  );

  /* ---------------- input report ---------------- */

  const inputReport = resolveInputReport(parsed, hole, drillHoleId);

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
