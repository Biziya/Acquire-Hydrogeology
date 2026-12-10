import { get } from "#shared/api/base.ts";
import { ENDPOINTS } from "#shared/api/endpoints.ts";
import type { Health } from "../types/health";

/** Asks the API whether it is up. Never cached: each call is a fresh check. */
export function fetchHealth(): Promise<Health> {
  return get<Health>(ENDPOINTS.health, { cache: "no-store" });
}
