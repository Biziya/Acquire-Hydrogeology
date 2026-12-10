/**
 * Who the backend says is using the app, from GET /api/User/Me.
 *
 * Display only: the frontend shows it, it never decides access with it.
 * The backend enforces permissions on every request.
 */
export type CurrentUser = {
  domain: string;
  /** Shown exactly as the backend sends it, e.g. "CORP\\a.purev". */
  username: string;
  displayName?: string;
  role: string;
  permissions: string[];
  /** How the backend identified the user, e.g. "Windows Authentication". */
  authMethod: string;
  /** Not sent by the backend yet; the card falls back to MOCK_ACCESS_LEVEL. */
  accessLevel?: string;
  /**
   * When the backend confirmed this identity: ISO 8601 UTC, set by the
   * SERVER's clock for this request. Never filled in on the client.
   */
  verifiedAt: string;
};
