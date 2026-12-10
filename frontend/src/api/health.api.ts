import { get } from "./base";
import { ENDPOINTS } from "./endpoints";
import type { Health } from "../types/health";

/** Asks the API whether it is up. Never cached: each call is a fresh check. */
export function fetchHealth(): Promise<Health> {
  return get<Health>(ENDPOINTS.health, { cache: "no-store" });
}
