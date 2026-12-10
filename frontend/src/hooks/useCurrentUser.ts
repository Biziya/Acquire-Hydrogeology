import { useCurrentUserStore } from "../store/useCurrentUserStore";

/**
 * The current user, as the backend last confirmed it.
 *
 * Read-only: SessionMonitor decides when to ask the backend again (on
 * load, when the tab comes back, when the connection recovers).
 */
export function useCurrentUser() {
  const user = useCurrentUserStore((state) => state.user);
  const error = useCurrentUserStore((state) => state.error);
  const checking = useCurrentUserStore((state) => state.checking);

  return { user, error, checking };
}
