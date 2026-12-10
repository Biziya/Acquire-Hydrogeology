import { del, get, put } from "#shared/api/base.ts";
import { ENDPOINTS } from "#shared/api/endpoints.ts";

import type {
  ReferenceRow,
  ReferenceTableDefinition,
} from "../types/referenceTable.types";

/** Every editable table and its columns. The page builds itself from this. */
export async function fetchReferenceDefinitions(): Promise<
  ReferenceTableDefinition[]
> {
  return get<ReferenceTableDefinition[]>(ENDPOINTS.referenceTable.definitions);
}

export async function fetchReferenceRows(
  key: string,
): Promise<ReferenceRow[]> {
  return get<ReferenceRow[]>(ENDPOINTS.referenceTable.rows(key));
}

export async function saveReferenceRow(
  key: string,
  id: string | null,
  values: ReferenceRow,
): Promise<ReferenceRow> {
  return put<ReferenceRow, { id: string | null; values: ReferenceRow }>(
    ENDPOINTS.referenceTable.save(key),
    { id, values },
  );
}

export async function deleteReferenceRow(
  key: string,
  id: string,
): Promise<void> {
  return del(ENDPOINTS.referenceTable.remove(key, id));
}
