import { get, getOrNull } from "./base";
import { ENDPOINTS } from "./endpoints";

import type { Drillhole } from "../types/common.types";

export async function fetchDrillHolesByProject(
  projectId: string,
): Promise<Drillhole[]> {
  return get<Drillhole[]>(
    ENDPOINTS.drillHole.getByProject(encodeURIComponent(projectId)),
  );
}

export async function fetchDrillHoleById(
  holeId: string,
): Promise<Drillhole | null> {
  return getOrNull<Drillhole>(
    ENDPOINTS.drillHole.getById(encodeURIComponent(holeId)),
  );
}
