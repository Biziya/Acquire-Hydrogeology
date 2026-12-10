import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";

import type { TubingInstructionModel } from "../types.ts";

import { tubingDepthExceedsInstruction } from "#shared/utils/instructionDepth.ts";

/** Problems that block saving and printing a tubing instruction. */
export function tubingInstructionValidationErrors(
  activeTubingInstruction: TubingInstructionModel | null,
  generalInfo: GeneralInfo | null,
  instructionDepth: number | null,
): string[] {
  const errors: string[] = [];
  const instruction = activeTubingInstruction;
  const allocatedCentralizers = generalInfo?.numberOfCentraliser ?? null;

  if (!instruction) {
    return errors;
  }

  // Compare against the instruction depth, never the realised collar depth.
  if (
    tubingDepthExceedsInstruction(
      instruction.tubingBottomDepth,
      instructionDepth,
    )
  ) {
    errors.push(
      `Tubing bottom depth (${instruction.tubingBottomDepth} m) cannot be ` +
        `deeper than the requested drilling depth (${instructionDepth} m).`,
    );
  }

  // Without this the diagram falls back to the total interval length and
  // the string always fills the borehole regardless of the real depth.
  if (
    instruction.intervals.length > 0 &&
    (instruction.tubingBottomDepth === null ||
      instruction.tubingBottomDepth <= 0)
  ) {
    errors.push(
      "Tubing bottom depth is required once intervals have been added.",
    );
  }

  // Sequence drives the derived screen depths and the diagram's stacking
  // order, so a duplicate silently corrupts both.
  const sequences = instruction.intervals.map((row) => row.sequence);

  if (new Set(sequences).size !== sequences.length) {
    errors.push("Interval sequence numbers must be unique.");
  }

  const usedCentralizers = instruction.intervals.filter(
    (interval) => interval.hasCentralizer,
  ).length;

  if (
    allocatedCentralizers !== null &&
    usedCentralizers > allocatedCentralizers
  ) {
    errors.push(
      `${usedCentralizers} intervals are marked with a centralizer, but ` +
        `General Info allocates ${allocatedCentralizers}.`,
    );
  }

  return errors;
}
