# Backend contract: `/api/Health` and `/api/User/Me`

These two endpoints feed the sidebar status footer and the user card in the top bar. Both are implemented in `backend/hydrogeology-aquire-backend`.

| Endpoint | Auth | Purpose |
| --- | --- | --- |
| `GET /api/Health` | none | Is the API up? Polled every 30 s (every 10 s while offline), paused while the tab is hidden. |
| `GET /api/User/Me` | Windows authentication | Who the caller is, checked on this request. |

Both send `Cache-Control: no-store`.

## `GET /api/Health`

`HealthController`, `[AllowAnonymous]`. It always answers 200 while the API runs.

```json
{ "status": "ok", "serverTime": "2026-12-10T09:13:00Z", "apiVersion": "1.0.0" }
```

- `status` is `"degraded"`, still with HTTP 200, when a `SELECT 1` against the database fails or takes longer than 2 s. The failure is logged at Warning with the error type and message, never the connection string.
- `apiVersion` is the backend assembly version (`<Version>` in the csproj, currently `1.0.0`).

## `GET /api/User/Me`

`UserController.Me`, `[Authorize]`, using the Negotiate (Kerberos/NTLM) scheme.

**200** when the identity is verified:

```json
{
  "domain": "CORP",
  "username": "CORP\\a.purev",
  "displayName": "a.purev",
  "role": "Editor",
  "permissions": ["Overview", "WellPassport.Edit", "FieldData.View"],
  "authMethod": "Windows Authentication",
  "verifiedAt": "2026-12-10T09:13:00Z"
}
```

**401** with `WWW-Authenticate: Negotiate` when the identity cannot be verified. The body is a ProblemDetails and carries no user data.

### Field rules

- `username` and `domain` come only from the authenticated Windows identity (`User.Identity.Name`, `DOMAIN\user`). Query strings and headers the client can set are never read; a test checks this.
- `displayName` is a given-name claim if the identity carries one. Otherwise it is the account part of `username`. There is no Active Directory lookup yet.
- `authMethod` is `"Windows Authentication"` for Negotiate, NTLM and Kerberos.
- `verifiedAt` is the server's UTC time when this request was authenticated. It is set on every call and never stored or cached, so each `/User/Me` call returns the current server time.
- `accessLevel` (string, optional) is **not sent yet**. Until it is, the user card shows `MOCK_ACCESS_LEVEL` (`frontend/src/utils/accessLevel.ts`, "Level 1 · Developer"). Once the backend adds the field, the card shows it with no frontend change. The mock is for display only and is never used for an access check.

### Where role and permissions come from

They come from the `AccessControl` section of the configuration (`appsettings.json`, an environment-specific file, user secrets or environment variables):

```json
"AccessControl": {
  "Roles":  { "Editor": [ "Overview", "WellPassport.Edit" ], "Viewer": [ "Overview" ] },
  "Users":  { "DOMAIN\\some.user": "Editor" },
  "Groups": { "DOMAIN\\Some-Group": "Viewer" }
}
```

Resolution (`Services/AccessControlService.cs`, case-insensitive):

1. An entry for the user in `Users`.
2. Otherwise, the first of the user's Windows groups (as `DOMAIN\Group`) found in `Groups`.
3. Otherwise, role `"None"` and no permissions.

The section ships empty. Fill it in per environment with the real group names. Role resolution is logged at Debug only, and permission lists are never logged.

## How the frontend reads the responses

| Response | `/User/Me` card | `/Health` footer |
| --- | --- | --- |
| 200 | Account, Domain, Last verified (`verifiedAt` via `toLocaleString()`), Access level | Online, "Server reachable" |
| 401 / 403 | "Your identity could not be confirmed by the server." | n/a |
| 5xx / network error | Keeps the last rows; the message above if there never were any | Offline, "Server unreachable", after 2 failures in a row |
| browser offline | (unchanged) | Offline, "No internet connection" |

The first successful check after Offline turns the footer back to Online and re-checks `/User/Me`.

## Running with Windows authentication

- **Kestrel** (`dotnet run`, local development): works as is with `Microsoft.AspNetCore.Authentication.Negotiate`. Browsers send credentials to `localhost` automatically.
- **IIS**: enable *Windows Authentication* and keep *Anonymous Authentication* enabled as well, because `/api/Health` and the existing endpoints are anonymous.
- **Vite dev proxy**: NTLM is a multi-step handshake that must stay on one TCP connection. `frontend/vite.config.ts` gives each browser connection its own upstream socket (`keepWindowsAuthConnection`) so that it does.
  - Without that, `/User/Me` returns 400 through the proxy.
  - Fallback: set `VITE_API_URL=http://localhost:5158/api` and add the frontend's origin to `Cors:AllowedOrigins`. CORS already has `AllowCredentials()`, and the API client sends `credentials: "include"`.

## Security notes

- `/User/Me` is **for display only**. Hiding something in the UI is not access control.
- Endpoints other than `/User/Me` **do not check permissions yet**. They are open, as they were before this change. Adding `[Authorize(Policy = ...)]` per endpoint, or a fallback policy, is the follow-up.

## Why `/User/Me` returned 502

Nothing was listening on port 5158: the backend was not running, so the Vite proxy could not connect and answered 502. Even with the backend running, the route did not exist, because there was no `UserController` and no authentication, so it would have returned 404.
