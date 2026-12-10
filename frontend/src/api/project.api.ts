import { get, getOrNull } from "./base";
import { ENDPOINTS } from "./endpoints";

import type { Project } from "../types/common.types";

/** Projects, each with its drill holes, coordinate systems and hole types. */
export async function fetchProjects(): Promise<Project[]> {
  return get<Project[]>(ENDPOINTS.project.getAll);
}

export async function fetchProjectByHoleId(
  holeId: string,
): Promise<Project | null> {
  return getOrNull<Project>(
    ENDPOINTS.project.getByHoleId(encodeURIComponent(holeId)),
  );
}
