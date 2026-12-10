/** Whether the app can reach the API. */
export type ConnectionState = "online" | "offline";

/**
 * Failed checks in a row before showing offline. One slow request on its
 * own should not make the dot flicker red.
 */
export const OFFLINE_AFTER_FAILURES = 2;

/** Poll interval while online. */
export const POLL_ONLINE_MS = 30_000;

/** Poll interval while offline, so the dot turns green again quickly. */
export const POLL_OFFLINE_MS = 10_000;

export function connectionState(browserOffline: boolean, failures: number): ConnectionState {
  return browserOffline || failures >= OFFLINE_AFTER_FAILURES ? "offline" : "online";
}

export function pollInterval(state: ConnectionState): number {
  return state === "online" ? POLL_ONLINE_MS : POLL_OFFLINE_MS;
}
