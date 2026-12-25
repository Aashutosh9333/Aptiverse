import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { isProduction } from "../config/env.js";
import {
  ApiError,
  NotFoundError,
  RateLimitError,
  asPrismaKnownError,
} from "../shared/errors.js";
import { logger } from "../shared/logger.js";

// Central error handling. Response body is backward compatible with the
// pre-B00 shape the frontend depends on (`data.error` is a string code);
// success/message/details/requestId are additive. Plain-object details are
// also spread at the top level so legacy fields (submissionId,
// currentRevision, status, evidenceId, retryAfterSeconds) keep working.

interface MappedError {
  status: number;
  code: string;
  message: string;
  details?: Record<string, unknown> | unknown[];
}

function mapError(err: unknown): MappedError {
  if (err instanceof ApiError) {
    return {
      status: err.status,
      code: err.code,
      message: err.message,
      details: err.details,
    };
  }

  if (err instanceof ZodError) {
    return {
      status: 422,
      code: "VALIDATION_ERROR",
      message: "Validation failed.",
      details: err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    };
  }

  const prisma = asPrismaKnownError(err);
  if (prisma) {
    switch (prisma.code) {
      case "P2002":
        return { status: 409, code: "CONFLICT", message: "Resource already exists." };
      case "P2003":
        return {
          status: 422,
          code: "VALIDATION_ERROR",
          message: "Referenced resource does not exist.",
        };
      case "P2025":
        return { status: 404, code: "NOT_FOUND", message: "Not found." };
      case "P1001":
      case "P1002":
      case "P2024":
        return {
          status: 503,
          code: "DATABASE_UNAVAILABLE",
          message: "Database unavailable.",
        };
      default:
        break;
    }
  }
  if (
    err instanceof Error &&
    (err.name === "PrismaClientInitializationError" ||
      err.name === "PrismaClientRustPanicError")
  ) {
    return {
      status: 503,
      code: "DATABASE_UNAVAILABLE",
      message: "Database unavailable.",
    };
  }

  // body-parser failures (malformed JSON, oversized payload).
  const bodyError = err as { type?: string; status?: number } | null;
  if (bodyError && typeof bodyError === "object") {
    if (
      bodyError.type === "entity.parse.failed" ||
      (err instanceof SyntaxError && "body" in (err as object))
    ) {
      return { status: 400, code: "INVALID_JSON", message: "Malformed JSON body." };
    }
    if (bodyError.type === "entity.too.large") {
      return {
        status: 413,
        code: "PAYLOAD_TOO_LARGE",
        message: "Request body too large.",
      };
    }
  }

  return {
    status: 500,
    code: "INTERNAL",
    message: isProduction
      ? "Internal server error."
      : err instanceof Error
        ? err.message
        : "Internal server error.",
  };
}

export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(new NotFoundError("NOT_FOUND", `No route for ${req.method} ${req.path}.`));
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }
  const mapped = mapError(err);
  const meta = {
    requestId: req.requestId,
    method: req.method,
    path: req.path,
    status: mapped.status,
    code: mapped.code,
    ...(req.user ? { userId: req.user.id } : {}),
  };
  if (mapped.status >= 500) {
    logger.error("request failed", { ...meta, err });
  } else {
    logger.warn("request failed", meta);
  }

  if (err instanceof RateLimitError) {
    res.setHeader("Retry-After", String(err.retryAfterSeconds));
  }

  const details = mapped.details;
  // B18: legacy detail fields are spread at the top level, but they must
  // never overwrite the envelope itself (success/error/message/details/
  // requestId) — a detail key collision previously could spoof the code.
  const RESERVED = new Set(["success", "error", "message", "details", "requestId"]);
  const spread =
    details && !Array.isArray(details)
      ? Object.fromEntries(
          Object.entries(details).filter(([key]) => !RESERVED.has(key)),
        )
      : {};
  res.status(mapped.status).json({
    success: false,
    error: mapped.code,
    message: mapped.message,
    ...(details !== undefined ? { details } : {}),
    ...spread,
    requestId: req.requestId,
  });
}
