// Workbook-level checks: the masterfile version, the sheets present,
// which drillhole the file is for, and whether that hole has a depth.

import { normaliseHoleId } from "../parseMasterfile.ts";
import type { ParsedMasterfile } from "../masterfileTypes.ts";

import type { Drillhole, Project } from "#shared/types/common.types.ts";

import { compareFinalDepth } from "./finalDepth.ts";
import type { IssueLog } from "./issueLog.ts";

/** The version of the masterfile this importer was written against. */
export const SUPPORTED_VERSION = "8.1";

/** Matches the workbook to a drillhole, logging what stands in the way. */
export function resolveHole(
  log: IssueLog,
  parsed: ParsedMasterfile,
  projects: Project[],
): { holeId: string | null; project: Project | null; hole: Drillhole | null } {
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

  return { holeId, project, hole };
}
