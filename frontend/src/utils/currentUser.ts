// src/utils/currentUser.ts
//
// Pure helpers behind the top bar's user menu, kept free of React and
// of the API client so they can be unit tested under `node --test`.

import type { CurrentUser } from "../types/currentUser.ts";

/** Opening the menu re-checks data older than this. */
export const RECHECK_ON_OPEN_AFTER_MS = 5 * 60 * 1000;

/** Whether an HTTP status means the backend refused the identity. */
export function isRejected(status: number | null | undefined): boolean {
  return status === 401 || status === 403;
}

/**
 * Two letters for the avatar: the first two of the display name, or of
 * the account after the domain. "Bek" -> "BE", "CORP\\a.purev" -> "AP".
 */
export function initials(user: Pick<CurrentUser, "username" | "displayName">): string {
  const source =
    user.displayName?.trim() || user.username.slice(user.username.lastIndexOf("\\") + 1);

  const letters = source.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2);

  return letters ? letters.toUpperCase() : "?";
}

/** The server's timestamp in the viewer's locale and time zone. */
export function formatVerifiedAt(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}
