import { getOrNull, put } from "./base";
import { ENDPOINTS } from "./endpoints";

import type { TubingInstructionModel } from "../types/tubingInstruction.types";

/** Null when the hole has no tubing instruction recorded yet. */
export async function fetchTubingInstruction(
  drillHoleId: string,
): Promise<TubingInstructionModel | null> {
  return getOrNull<TubingInstructionModel>(
    ENDPOINTS.tubingInstruction.get(encodeURIComponent(drillHoleId)),
  );
}

export async function updateTubingInstruction(
  tubingInstruction: TubingInstructionModel,
): Promise<TubingInstructionModel> {
  return put<TubingInstructionModel, TubingInstructionModel>(
    ENDPOINTS.tubingInstruction.update,
    tubingInstruction,
  );
}
