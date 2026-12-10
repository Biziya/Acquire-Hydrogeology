/** GET /api/Health. See docs/backend-user-status-contract.md. */
export type Health = {
  /** "degraded" means the API answered but its database check failed. */
  status: "ok" | "degraded";
  /** Server UTC time, ISO 8601. */
  serverTime: string;
  apiVersion: string;
};
