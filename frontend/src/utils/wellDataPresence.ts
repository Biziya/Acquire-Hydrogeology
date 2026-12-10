/** A saved record exists; this does not imply completeness or validation. */
export type PresenceState = "present" | "absent" | "loading" | "error";
export type WellDataPresence = {
  caliper: PresenceState;
  airlift: PresenceState;
  logCompletion: PresenceState;
};
export const LOADING_PRESENCE: WellDataPresence = {
  caliper: "loading", airlift: "loading", logCompletion: "loading",
};

export function presenceFromRecord(value: unknown): PresenceState {
  return value === null || value === undefined ? "absent" : "present";
}
