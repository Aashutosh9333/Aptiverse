import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { recordRequest } from "../infra/metrics.js";
import { logger } from "../shared/logger.js";
import "../shared/types.js";

// Assigns a requestId (honouring a sane inbound x-request-id), echoes it in
// the x-request-id response header, and logs method/path/status/duration.
// Query strings are not logged (they may carry tokens).

const SANE_REQUEST_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{7,127}$/;

export function requestContext(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const inbound = req.headers["x-request-id"];
  req.requestId =
    typeof inbound === "string" && SANE_REQUEST_ID.test(inbound)
      ? inbound
      : randomUUID();
  res.setHeader("x-request-id", req.requestId);

  const startedAt = process.hrtime.bigint();
  res.on("finish", () => {
    const durationMs =
      Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const meta = {
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 10) / 10,
      ...(req.user ? { userId: req.user.id } : {}),
    };
    recordRequest(res.statusCode, durationMs);
    if (res.statusCode >= 500) logger.error("request completed", meta);
    else if (res.statusCode >= 400) logger.warn("request completed", meta);
    else logger.info("request completed", meta);
  });
  next();
}
