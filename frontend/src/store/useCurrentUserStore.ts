import { create } from "zustand";

import { ApiError } from "#shared/api/base.ts";
import { fetchCurrentUser } from "../api/user.api";
import type { CurrentUser } from "../types/currentUser";
import { isRejected } from "../utils/currentUser";

type CheckError = {
  /** HTTP status, or 0 when the API could not be reached. */
  status: number;
  message: string;
};

type CurrentUserState = {
  /** The last identity the backend confirmed. */
  user: CurrentUser | null;
  /** Why the last check failed; null after a successful one. */
  error: CheckError | null;
  /** A check is in flight. */
  checking: boolean;
  /** Asks the backend again. A call made while one is running is dropped. */
  verify: () => Promise<void>;
};

/**
 * Who is using the app, as the backend last confirmed it.
 *
 * In memory only, deliberately: identity is re-asked on every load and
 * never written to localStorage or sessionStorage, where it would
 * outlive the session it describes.
 */
export const useCurrentUserStore = create<CurrentUserState>((set, get) => ({
  user: null,
  error: null,
  checking: false,

  async verify() {
    if (get().checking) return;
    set({ checking: true });

    try {
      const user = await fetchCurrentUser();
      set({ user, error: null, checking: false });
    } catch (caught) {
      const error: CheckError =
        caught instanceof ApiError
          ? { status: caught.status, message: caught.message }
          : { status: 0, message: caught instanceof Error ? caught.message : String(caught) };

      set((state) => ({
        // A rejected session drops what it knew; any other failure keeps
        // the last good answer, shown as stale.
        user: isRejected(error.status) ? null : state.user,
        error,
        checking: false,
      }));
    }
  },
}));
