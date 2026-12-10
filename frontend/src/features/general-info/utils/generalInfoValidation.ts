// src/utils/generalInfoValidation.ts
//
// Why a save is refused, said on screen rather than by SQL Server.
//
// The testers hit this on the Client field: leaving it on "Select
// client" made Save do nothing at all, with no message explaining what
// was wrong or which field to fix (TC-GEN-308, TC-GEN-309). The
// database has the foreign key, so the request failed server-side and
// the page swallowed the rejection.

import { contradictsPurpose, expectedReducer } from "#shared/utils/casingPurpose.ts";

import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";

export type FieldIssue = {
  field: keyof GeneralInfo;
  /** "missing" issues are collapsed into one sentence by summariseIssues. */
  kind?: "missing" | "invalid";
  /** The label as it appears on the sheet, so the message is findable. */
  label: string;
  message: string;
  severity: "error" | "warning";
};

/**
 * Fields the record cannot be saved without. Agreed as the likely
 * mandatory set in TC-GEN-410; confirm with the business before
 * treating this list as final.
 */
export const REQUIRED: { field: keyof GeneralInfo; label: string }[] = [
  { field: "clientId", label: "Client" },
  { field: "rigId", label: "Rig" },
  /* The requested drilling depth is editable but optional for legacy records. */
  { field: "diameterId", label: "Diameter" },
];

/**
 * Whether a row carries a mandatory field, looked up by the label the
 * sheet shows.
 *
 * Driven from REQUIRED rather than from a second list on the form, so
 * the asterisk and the message that refuses the save can never
 * disagree about which fields are mandatory. A label is used as the
 * key because that is all a row knows about itself; `requiredLabels`
 * is asserted against the cards in the tests so a renamed row shows up
 * as a failure rather than as a quietly missing marker.
 */
export function isRequiredLabel(label: string): boolean {
  return REQUIRED.some((entry) => entry.label === label);
}

/** Every mandatory field's label, for tests and for a legend. */
export function requiredLabels(): string[] {
  return REQUIRED.map((entry) => entry.label);
}

/*
 * The limits the database actually enforces, so an overflow is caught
 * on screen rather than coming back as "Arithmetic overflow error
 * converting numeric to data type numeric", which names no field.
 *
 *   DECIMAL(9,3) -> 999999.999
 *   SMALLINT     -> 32767
 */
const DECIMAL_9_3_MAX = 999999.999;
const SMALLINT_MAX = 32767;

function isMissing(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  return false;
}

export function validateGeneralInfo(
  generalInfo: GeneralInfo | null,
  /**
   * The hole's purpose, from acQuire's SubPurpose column.
   *
   * An injector is one diameter all the way down; a producer steps and
   * therefore has a reducer. Passing it lets the sheet say when what
   * is recorded disagrees with what the hole is for.
   */
  subPurpose?: string | null,
  /** Actual collar MaxDepth; never treat this as the instruction depth. */
  maxDepth?: number | null,
): FieldIssue[] {
  if (!generalInfo) return [];

  const issues: FieldIssue[] = [];

  if (contradictsPurpose(subPurpose, generalInfo.isCrossoverReducer)) {
    const expected = expectedReducer(subPurpose);

    issues.push({
      severity: "warning",
      field: "isCrossoverReducer",
      label: "Reducer - Crossover",
      message: expected
        ? `This hole is a ${subPurpose}, which steps, so it should have a reducer and two casing sizes.`
        : `This hole is an ${subPurpose}, which is one diameter all the way down, so it should have no reducer.`,
    });
  }

  for (const { field, label } of REQUIRED) {
    if (isMissing(generalInfo[field])) {
      issues.push({
        field,
        label,
        kind: "missing",
        message: `${label} is required before this sheet can be saved.`,
        severity: "error",
      });
    }
  }

  /* The instruction depth is requested, not the realised collar MaxDepth.
   * Keep the realised depth available for future factual checks, but do
   * not reject or warn that a requested depth exceeds what was drilled. */
  const requestedDrillingDepth = generalInfo.finalDepthInstruction ?? null;
  void maxDepth;

  const {
    reamingDepthInstruction: reamingDepth,
    topCoringDepth,
    bottomCoringDepth,
    isCoring,
    numberOfCentraliser,
    nominalDiameterUpperCasing: upperCasing,
    nominalDiameterLowerCasing: lowerCasing,
    isCrossoverReducer,
  } = generalInfo;

  // Depths and counts are never negative (TC-GEN-401, TC-GEN-409).
  const nonNegative: {
    value?: number;
    label: string;
    field: keyof GeneralInfo;
  }[] = [
    {
      value: generalInfo.finalDepthInstruction,
      label: "Final Drilling Depth Instruction",
      field: "finalDepthInstruction",
    },
    {
      value: reamingDepth,
      label: "Reaming Depth Instruction",
      field: "reamingDepthInstruction",
    },
    {
      value: topCoringDepth,
      label: "Top Coring Depth",
      field: "topCoringDepth",
    },
    {
      value: bottomCoringDepth,
      label: "Bottom Coring Depth",
      field: "bottomCoringDepth",
    },
    {
      value: numberOfCentraliser,
      label: "Number of Centraliser",
      field: "numberOfCentraliser",
    },
  ];

  for (const { value, label, field } of nonNegative) {
    if (value !== undefined && value !== null && value < 0) {
      issues.push({
        field,
        label,
        message: `${label} cannot be negative.`,
        severity: "error",
      });
    }
  }

  if (numberOfCentraliser !== undefined && numberOfCentraliser !== null) {
    if (!Number.isInteger(numberOfCentraliser)) {
      issues.push({
        field: "numberOfCentraliser",
        label: "Number of Centraliser",
        message: "Centraliser count must be a whole number.",
        severity: "error",
      });
    } else if (numberOfCentraliser > SMALLINT_MAX) {
      issues.push({
        field: "numberOfCentraliser",
        label: "Number of Centraliser",
        message: `Centraliser count cannot be above ${SMALLINT_MAX}.`,
        severity: "error",
      });
    }
  }

  // Every depth on this sheet is DECIMAL(9,3).
  for (const { value, label, field } of nonNegative) {
    if (value !== undefined && value !== null && value > DECIMAL_9_3_MAX) {
      issues.push({
        field,
        label,
        message: `${label} cannot be above ${DECIMAL_9_3_MAX} m.`,
        severity: "error",
      });
    }
  }

  /*
   * The rules below are warnings, not blocks. TC-GEN-404 to TC-GEN-408
   * are still to be confirmed with the hydrogeologist, and the testers
   * noted that several are advisory — a reaming depth slightly past the
   * final depth is a real situation, not a typo. Warning keeps the
   * check visible without stopping a legitimate save.
   */
  if (isCoring && topCoringDepth != null && bottomCoringDepth != null) {
    if (topCoringDepth >= bottomCoringDepth) {
      issues.push({
        field: "topCoringDepth",
        label: "Coring depths",
        message: "Top coring depth should be above the bottom coring depth.",
        severity: "warning",
      });
    }

    if (requestedDrillingDepth != null && bottomCoringDepth > requestedDrillingDepth) {
      issues.push({
        field: "bottomCoringDepth",
        label: "Bottom Coring Depth",
        message: `Bottom coring depth exceeds the requested drilling depth of ${requestedDrillingDepth} m.`,
        severity: "warning",
      });
    }
  }

  /* Do not compare the requested reaming depth to realised MaxDepth:
   * a requested value may be deeper than what was ultimately drilled. */

  if (isCrossoverReducer && upperCasing != null && lowerCasing != null) {
    if (upperCasing < lowerCasing) {
      issues.push({
        field: "nominalDiameterUpperCasing",
        label: "Casing diameters",
        message:
          "With a crossover, the upper casing is normally at least as wide as the lower casing.",
        severity: "warning",
      });
    }
  }

  return issues;
}

/** Only `error` issues stop a save. */
export function blocksSave(issues: FieldIssue[]): boolean {
  return issues.some((issue) => issue.severity === "error");
}

/** One sentence naming what to fix, for the banner. */
export function summariseIssues(issues: FieldIssue[]): string {
  const errors = issues.filter((issue) => issue.severity === "error");
  if (errors.length === 0) return "";

  /*
   * Each issue's own message, not a sentence rebuilt from its label.
   *
   * This used to say "<label> is required before this sheet can be
   * saved." for every error, whatever the cause - so a centraliser
   * count that failed the whole-number check was reported as missing,
   * and no amount of filling it in made the message go away.
   */
  /*
   * Missing fields are collapsed into one sentence - three repetitions
   * of "<field> is required before this sheet can be saved." is noise -
   * while anything else keeps its own wording, because those messages
   * say something a label cannot.
   */
  const missing = errors.filter((issue) => issue.kind === "missing");
  const other = errors.filter((issue) => issue.kind !== "missing");

  const sentences: string[] = [];

  if (missing.length === 1) {
    sentences.push(missing[0].message);
  } else if (missing.length > 1) {
    const labels = [...new Set(missing.map((issue) => issue.label))];
    const last = labels[labels.length - 1];
    const rest = labels.slice(0, -1).join(", ");

    sentences.push(
      `These fields are required before this sheet can be saved: ${rest} and ${last}.`,
    );
  }

  for (const message of new Set(other.map((issue) => issue.message))) {
    sentences.push(message);
  }

  return sentences.join(" ");
}
