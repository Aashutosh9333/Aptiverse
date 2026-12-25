// Typed API errors. The central error handler serialises these as
// { success: false, error: "<CODE>", message, details?, requestId } —
// `error` stays a string code for frontend backward compatibility.

export type ErrorDetails = Record<string, unknown> | unknown[];

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ErrorDetails;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ErrorDetails,
  ) {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type ErrorArgs = [code?: string, message?: string, details?: ErrorDetails];

function makeError(status: number, defaultCode: string, defaultMessage: string) {
  return class extends ApiError {
    constructor(...args: ErrorArgs) {
      const [code = defaultCode, message = defaultMessage, details] = args;
      super(status, code, message, details);
    }
  };
}

export const BadRequestError = makeError(400, "BAD_REQUEST", "Bad request.");
export const UnauthorizedError = makeError(
  401,
  "UNAUTHORIZED",
  "Authentication required.",
);
export const ForbiddenError = makeError(403, "FORBIDDEN", "Forbidden.");
export const NotFoundError = makeError(404, "NOT_FOUND", "Not found.");
export const ConflictError = makeError(409, "CONFLICT", "Conflict.");
export const ValidationError = makeError(
  422,
  "VALIDATION_ERROR",
  "Validation failed.",
);
export const UnavailableError = makeError(
  503,
  "SERVICE_UNAVAILABLE",
  "Service unavailable.",
);
export const InternalError = makeError(500, "INTERNAL", "Internal server error.");

export class RateLimitError extends ApiError {
  readonly retryAfterSeconds: number;
  constructor(retryAfterSeconds: number, message = "Too many requests.") {
    super(429, "RATE_LIMITED", message, { retryAfterSeconds });
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/** Duck-typed Prisma known-request error check (avoids coupling to client types). */
export interface PrismaKnownError {
  code: string;
  meta?: { target?: string | string[]; [key: string]: unknown };
  message: string;
}

export function asPrismaKnownError(err: unknown): PrismaKnownError | null {
  if (
    err !== null &&
    typeof err === "object" &&
    "code" in err &&
    typeof (err as { code: unknown }).code === "string" &&
    /^P\d{4}$/.test((err as { code: string }).code)
  ) {
    return err as PrismaKnownError;
  }
  return null;
}

export function isUniqueViolation(err: unknown): boolean {
  return asPrismaKnownError(err)?.code === "P2002";
}
