import { useConnectionStore } from "../store/useConnectionStore";

/**
 * The API connection as SessionMonitor last saw it. Read-only: the
 * polling happens once, in SessionMonitor, however many components ask.
 */
export function useConnectionStatus() {
  const state = useConnectionStore((store) => store.state);
  const browserOffline = useConnectionStore((store) => store.browserOffline);

  return { state, browserOffline };
}
