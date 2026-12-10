import { getOrNull, put } from "#shared/api/base.ts";
import { ENDPOINTS } from "#shared/api/endpoints.ts";

import type { CompletionInstructionModel } from "../types/completionInstruction.types";

/** Null when the hole has no completion instruction recorded yet. */
export async function fetchCompletionInstruction(
  drillHoleId: string,
): Promise<CompletionInstructionModel | null> {
  return getOrNull<CompletionInstructionModel>(
    ENDPOINTS.completionInstruction.get(encodeURIComponent(drillHoleId)),
  );
}

export async function updateCompletionInstruction(
  completionInstruction: CompletionInstructionModel,
): Promise<CompletionInstructionModel> {
  return put<CompletionInstructionModel, CompletionInstructionModel>(
    ENDPOINTS.completionInstruction.update,
    completionInstruction,
  );
}
