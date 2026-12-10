import { get } from "#shared/api/base.ts";
import { ENDPOINTS } from "#shared/api/endpoints.ts";
import type { CurrentUser } from "../types/currentUser";

/**
 * Asks the backend who the current user is, and has it re-confirm.
 *
 * `cache: "no-store"` because every call is meant to be a fresh check:
 * a cached answer would carry an old `verifiedAt` and read as stale.
 */
export function fetchCurrentUser(): Promise<CurrentUser> {
  return get<CurrentUser>(ENDPOINTS.user.me, { cache: "no-store" });
}
