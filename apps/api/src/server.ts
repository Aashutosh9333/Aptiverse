import type { Server } from "node:http";
import { createApp } from "./app.js";
import {
  authConfigured,
  dbConfigured,
  env,
  envWarnings,
  featureFlags,
} from "./config/env.js";
import { disconnectDb } from "./lib/db.js";
import { attachRealtime, closeRealtime } from "./modules/messaging/realtime.js";
import { logger } from "./shared/logger.js";

// Process entry point: listen + graceful shutdown. Importing app.ts (or
// index.ts) never starts a listener, so tests can use createApp() directly.

const app = createApp();

const server: Server = app.listen(env.PORT, () => {
  for (const warning of envWarnings) logger.warn(warning);
  logger.info("api listening", {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
    dbConfigured,
    authConfigured,
    demoMode: featureFlags.demoMode,
    rateLimiting: featureFlags.rateLimiting,
  });
});

// B07 realtime (Socket.IO) shares the HTTP server; PostgreSQL remains
// authoritative and REST works identically without a socket.
attachRealtime(server);

let shuttingDown = false;

async function shutdown(signal: string, exitCode = 0): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info("shutting down", { signal });
  const force = setTimeout(() => {
    logger.error("graceful shutdown timed out; forcing exit");
    process.exit(1);
  }, 10_000);
  force.unref();
  await closeRealtime().catch(() => {});
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await disconnectDb();
  clearTimeout(force);
  process.exit(exitCode);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.error("unhandled rejection", { err: reason });
  void shutdown("unhandledRejection", 1);
});
process.on("uncaughtException", (err) => {
  logger.error("uncaught exception", { err });
  void shutdown("uncaughtException", 1);
});
