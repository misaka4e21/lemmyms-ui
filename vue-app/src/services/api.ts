import { LemmyHttp } from "lemmy-js-client";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const sameOriginFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, credentials: "same-origin", cache: "no-store" });

// A relative base ensures the browser keeps tenant selection and session
// cookies on the public host serving this SPA.
export const lemmyApi = new LemmyHttp("", { fetchFunction: sameOriginFetch });

export function requestError(result: { state: string; err?: Error }): Error {
  return result.state === "failed" && result.err
    ? result.err
    : new Error("The Lemmy API request failed.");
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await sameOriginFetch(path, {
    ...init,
    headers: {
      ...(init.body && !(init.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...init.headers,
    },
  });
  const payload = await response.json().catch(() => undefined);
  if (!response.ok) {
    const data = payload as { error?: string; message?: string } | undefined;
    throw new ApiError(
      data?.message ?? data?.error ?? response.statusText,
      response.status,
      payload,
    );
  }
  return payload as T;
}

/** Sends a request whose successful response body must remain unread (for example, a JWT). */
export async function apiSend(
  path: string,
  init: RequestInit = {},
): Promise<void> {
  const response = await sameOriginFetch(path, {
    ...init,
    headers: {
      ...(init.body && !(init.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...init.headers,
    },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => undefined);
    const data = payload as { error?: string; message?: string } | undefined;
    throw new ApiError(
      data?.message ?? data?.error ?? response.statusText,
      response.status,
      payload,
    );
  }
}

/** Use the target backend's v3 compatibility route, which sets its HttpOnly JWT cookie. */
export async function loginWithCookie<TRequest extends object>(
  request: TRequest,
): Promise<void> {
  await apiFetch<unknown>("/api/v3/user/login", {
    method: "POST",
    body: JSON.stringify(request),
  });
}
