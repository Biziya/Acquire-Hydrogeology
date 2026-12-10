import { create } from "zustand";

import { fetchHealth } from "../api/health.api";
import { connectionState, type ConnectionState } from "../utils/connection";

type ConnectionStoreState = {
  state: ConnectionState;
  /** Failed health checks in a row. */
  failures: number;
  /** navigator.onLine was false, or the browser fired "offline". */
  browserOffline: boolean;
  /** When the last check finished, ok or not (ms since epoch). */
  lastCheckedAt: number | null;
  checking: boolean;
  /** Runs one health check. A call made while one is running is dropped. */
  check: () => Promise<void>;
  setBrowserOffline: (offline: boolean) => void;
};

const startsOffline = typeof navigator !== "undefined" && !navigator.onLine;

/**
 * Whether the API can be reached. Polled by SessionMonitor; everything
 * else only reads it.
 */
export const useConnectionStore = create<ConnectionStoreState>((set, get) => ({
  state: connectionState(startsOffline, 0),
  failures: 0,
  browserOffline: startsOffline,
  lastCheckedAt: null,
  checking: false,

  async check() {
    if (get().checking) return;
    set({ checking: true });

    let ok = true;
    try {
      // Any answer counts as reachable, "degraded" included.
      await fetchHealth();
    } catch {
      ok = false;
    }

    set((current) => {
      const failures = ok ? 0 : current.failures + 1;
      return {
        failures,
        state: connectionState(current.browserOffline, failures),
        lastCheckedAt: Date.now(),
        checking: false,
      };
    });
  },

  setBrowserOffline(offline) {
    set((current) => ({
      browserOffline: offline,
      state: connectionState(offline, current.failures),
    }));
  },
}));
