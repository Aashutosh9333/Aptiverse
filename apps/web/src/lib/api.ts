// Central API client: single-origin /api/* (Next rewrites to Express).
// Cookies carry the Better Auth session; no tokens in localStorage.
//
// Error contract (B00): the API returns
//   { success: false, error: "CODE", message, details?, requestId }
// where `error` is a stable string code. Legacy bodies ({ error: "CODE" },
// 501 stubs) and Better Auth bodies ({ code, message }) are also parsed.
// Every failure throws a typed ApiError — callers must not silently fall
// back to demo/mock data on an authenticated failure; surface it instead.
import { API_ROUTES } from "@aptiverse/api-contracts";
import type { ApiErrorBody } from "@aptiverse/types";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly requestId?: string;
  readonly retryAfterSeconds?: number;
  readonly details?: unknown;

  constructor(init: {
    code: string;
    status: number;
    message?: string;
    requestId?: string;
    retryAfterSeconds?: number;
    details?: unknown;
  }) {
    super(init.message ?? init.code);
    this.name = "ApiError";
    this.code = init.code;
    this.status = init.status;
    this.requestId = init.requestId;
    this.retryAfterSeconds = init.retryAfterSeconds;
    this.details = init.details;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

type UnauthorizedHandler = (error: ApiError) => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Register the session-expiry hook (e.g. AuthPanel flips to signed-out UI).
 * Fired on any 401 EXCEPT /api/auth/* (a failed sign-in is not an expiry),
 * which also prevents redirect/refetch loops. Returns an unregister fn.
 * The handler itself must be idempotent: a guest probing /users/me gets a
 * 401 too, so only act if a session was previously established.
 */
export function setUnauthorizedHandler(
  handler: UnauthorizedHandler | null,
): () => void {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

function toApiError(status: number, data: unknown, headers: Headers): ApiError {
  const body = (data ?? {}) as Partial<ApiErrorBody> & {
    code?: unknown;
    retryAfterSeconds?: unknown;
  };
  // New + legacy shape: error is the string code. Better Auth: { code, message }.
  const code =
    typeof body.error === "string"
      ? body.error
      : typeof body.code === "string"
        ? body.code
        : `HTTP_${status}`;
  const retryHeader = Number(headers.get("retry-after"));
  const retryAfterSeconds =
    typeof body.retryAfterSeconds === "number"
      ? body.retryAfterSeconds
      : Number.isFinite(retryHeader) && retryHeader > 0
        ? retryHeader
        : undefined;
  return new ApiError({
    code,
    status,
    message: typeof body.message === "string" ? body.message : code,
    requestId:
      typeof body.requestId === "string"
        ? body.requestId
        : (headers.get("x-request-id") ?? undefined),
    retryAfterSeconds,
    details: body.details,
  });
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError({
      code: "NETWORK_ERROR",
      status: 0,
      message: "Could not reach the server. Check your connection and retry.",
    });
  }
  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = toApiError(res.status, data, res.headers);
    if (error.isUnauthorized && !path.startsWith(`${API_ROUTES.auth}/`)) {
      try {
        unauthorizedHandler?.(error);
      } catch {
        // A broken expiry handler must not mask the original 401.
      }
    }
    throw error;
  }
  return data as T;
}

const post = (path: string, body: unknown) =>
  api(path, { method: "POST", body: JSON.stringify(body) });

export const authApi = {
  signUp: (name: string, email: string, password: string) =>
    post(`${API_ROUTES.auth}/sign-up/email`, { name, email, password }),
  signIn: (email: string, password: string) =>
    post(`${API_ROUTES.auth}/sign-in/email`, { email, password }),
  signOut: () => post(`${API_ROUTES.auth}/sign-out`, {}),
  getSession: () => api(`${API_ROUTES.auth}/get-session`),
  me: () =>
    api<{ user: { id: string; name: string; email: string; role?: string } }>(
      API_ROUTES.usersMe,
    ),
};
