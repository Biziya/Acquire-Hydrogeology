import { useEffect, useRef } from "react";

import { useConnectionStore } from "../../store/useConnectionStore";
import { useCurrentUserStore } from "../../store/useCurrentUserStore";
import { pollInterval } from "../../utils/connection";

/**
 * Runs the app's background checks, once: the API health poll and the
 * identity re-verification. Mounted a single time in AppLayout; the
 * sidebar footer and the user menu only read the stores it fills.
 *
 * - Health: now, then every 30 s while online, every 10 s while offline.
 *   Paused while the tab is hidden.
 * - Identity: on load, when the tab becomes visible, and when the
 *   connection comes back from offline.
 */
export function SessionMonitor() {
  const state = useConnectionStore((store) => store.state);
  const lastCheckedAt = useConnectionStore((store) => store.lastCheckedAt);
  const check = useConnectionStore((store) => store.check);
  const setBrowserOffline = useConnectionStore((store) => store.setBrowserOffline);
  const verify = useCurrentUserStore((store) => store.verify);

  // Identity on load, and whenever the tab comes back.
  useEffect(() => {
    void verify();

    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        void verify();
        void check();
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [verify, check]);

  // The browser's own view of the network.
  useEffect(() => {
    function onOnline() {
      setBrowserOffline(false);
      void check();
    }
    function onOffline() {
      setBrowserOffline(true);
    }

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [check, setBrowserOffline]);

  // Next health check: rescheduled after every check, at the pace the
  // current state calls for. The first one runs straight away.
  useEffect(() => {
    const delay = lastCheckedAt === null ? 0 : pollInterval(state);
    const id = window.setTimeout(() => {
      if (document.visibilityState === "visible") void check();
    }, delay);
    return () => window.clearTimeout(id);
  }, [state, lastCheckedAt, check]);

  // Offline -> online: the session may have changed while we were away.
  const previous = useRef(state);
  useEffect(() => {
    if (previous.current === "offline" && state === "online") void verify();
    previous.current = state;
  }, [state, verify]);

  return null;
}
