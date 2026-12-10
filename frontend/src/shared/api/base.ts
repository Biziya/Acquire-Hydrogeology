const rawBaseUrl = import.meta.env.VITE_API_URL;

/**
 * Where API calls go.
 *
 * Falling back to the relative "/api" rather than an absolute URL means the
 * app works with no .env at all: requests stay same-origin and the Vite dev
 * proxy forwards them to the backend, so CORS never comes into it. Set
 * VITE_API_URL to call a backend on another host directly.
 */
export const BASE_URL: string = rawBaseUrl || "/api";

export class ApiError extends Error {
  readonly status: number;
  readonly url: string;

  constructor(status: number, url: string, detail?: string) {
    // The detail comes from the API's ProblemDetails body when it sent one.
    // "HTTP error! status: 400" on its own tells the user nothing actionable.
    super(detail ?? `Request to ${url} failed with status ${status}.`);

    this.name = "ApiError";
    this.status = status;
    this.url = url;
  }
}

type ProblemDetails = {
  title?: string;
  detail?: string;
  status?: number;
  /**
   * ASP.NET's ValidationProblemDetails. Model-binding failures put the
   * useful part HERE and leave `title` as the generic "One or more
   * validation errors occurred.", which is what a save was reporting
   * when it said nothing more than that an error had happened.
   */
  errors?: Record<string, string[]>;
};

/** Turns the errors dictionary into one readable sentence. */
function describeValidationErrors(
  errors: Record<string, string[]>,
): string | undefined {
  const parts = Object.entries(errors)
    .map(([field, messages]) => {
      const text = (messages ?? []).join(" ");

      // A field of "" is a whole-request error, such as an unparseable
      // body; naming it would be noise.
      return field ? `${field}: ${text}` : text;
    })
    .filter(Boolean);

  return parts.length > 0 ? parts.join(" ") : undefined;
}

/**
 * Pulls a human-readable message out of a failed response, falling back
 * quietly when the body is empty or not the shape we expect.
 */
async function readErrorDetail(response: Response): Promise<string | undefined> {
  try {
    const text = await response.text();

    if (!text) {
      return undefined;
    }

    const contentType = response.headers.get("content-type") ?? "";

    if (!contentType.includes("json")) {
      return text;
    }

    const problem = JSON.parse(text) as ProblemDetails;

    const fromErrors = problem.errors
      ? describeValidationErrors(problem.errors)
      : undefined;

    /*
     * Field errors first: they name what to fix. `detail` next, which
     * the backend fills with the specific cause. `title` last, because
     * on a 500 it is only ever "An error occurred while processing your
     * request." - true, and useless.
     */
    const message = fromErrors ?? problem.detail ?? problem.title;

    if (!message) return undefined;

    // A bare generic title is worth less than nothing on its own, so it
    // carries the status code to give the reader something to quote.
    const isGeneric =
      message === problem.title &&
      /^(an error occurred|one or more validation errors)/i.test(message);

    return isGeneric ? `${message} (HTTP ${response.status})` : message;
  } catch {
    // A malformed error body must not mask the status code.
    return undefined;
  }
}

async function request(url: string, init?: RequestInit): Promise<Response> {
  let response: Response;

  try {
    // Sends the Windows-auth credentials when VITE_API_URL points at
    // another origin; same-origin calls behave exactly as before.
    response = await fetch(`${BASE_URL}${url}`, { credentials: "include", ...init });
  } catch {
    // fetch only rejects on network-level failures, which read very
    // differently to an API error and deserve their own message. The original
    // cause carries no detail worth surfacing.
    throw new ApiError(
      0,
      url,
      "Could not reach the API. Check that the backend is running and that VITE_API_URL is correct.",
    );
  }

  if (!response.ok) {
    throw new ApiError(response.status, url, await readErrorDetail(response));
  }

  return response;
}

const JSON_HEADERS = {
  "Content-Type": "application/json",
};

/**
 * Parses a JSON body, tolerating the empty 204 responses some endpoints
 * return. Callers that expect a body get null and can decide what that means.
 */
async function parseJson<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return null as T;
  }

  const text = await response.text();

  return (text ? JSON.parse(text) : null) as T;
}

export async function get<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await request(url, init);

  return parseJson<T>(response);
}

/** Write endpoints return the saved entity, re-read from the database. */
export async function put<TResponse, TRequest = unknown>(
  url: string,
  body: TRequest,
): Promise<TResponse> {
  const response = await request(url, {
    method: "PUT",
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });

  return parseJson<TResponse>(response);
}

export async function post<TResponse, TRequest = unknown>(
  url: string,
  body: TRequest,
): Promise<TResponse> {
  const response = await request(url, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });

  return parseJson<TResponse>(response);
}

export async function del(url: string): Promise<void> {
  await request(url, {
    method: "DELETE",
  });
}

/**
 * Runs a GET that is allowed to come back empty, turning 404 into null.
 * Several records (airlift sheets, completion instructions) simply do not
 * exist until someone creates them, and that is not an error.
 */
export async function getOrNull<T>(
  url: string,
  signal?: AbortSignal,
): Promise<T | null> {
  try {
    return await get<T>(url, signal ? { signal } : undefined);
  } catch (caughtError) {
    if (caughtError instanceof ApiError && caughtError.status === 404) {
      return null;
    }

    throw caughtError;
  }
}
