import { hostname } from "node:os";
import { env, envWarnings } from "./config/env.js";
import { sendEmailAdapter } from "./infra/email.js";
import {
  enqueueOutbox,
  pgOutboxStore,
  startWorker,
  type OutboxHandler,
  type RawSql,
} from "./infra/outbox.js";
import { disconnectDb, getDbClient } from "./lib/db.js";
import { logger } from "./shared/logger.js";

// B18 phase 10 — background worker entry point (separate process).
//
// Run:  WORKER_ENABLED=true pnpm --filter @aptiverse/api worker
//   or: WORKER_ENABLED=true node apps/api/dist/worker.js
// The API process never starts this loop. Without a deployed worker,
// outbox rows stay `pending` and operations jobs are operator-processed
// from admin Operations (existing behaviour, honestly labelled in
// health). Deploy exactly one worker for the pilot; more are safe
// (SKIP LOCKED claims + leases) once load justifies it.
//
// Scheduler: this process also enqueues the recurring operations jobs
// on an interval with a per-window dedupeKey, so multiple workers /
// restarts cannot double-enqueue a window. `notification-digest` is
// deliberately NOT scheduled: it has no email pipeline and would only
// dead-letter (see operations/jobs.ts).

const SCHEDULE: Array<{ jobKey: string; everyMs: number }> = [
  { jobKey: "enforcement-expiry", everyMs: 15 * 60_000 },
  { jobKey: "announcement-publish", everyMs: 5 * 60_000 },
  { jobKey: "export-expiry", everyMs: 60 * 60_000 },
  { jobKey: "account-deletion-due", everyMs: 60 * 60_000 },
  { jobKey: "scheduled-publication", everyMs: 15 * 60_000 },
];

function handlers(db: RawSql): Record<string, OutboxHandler> {
  void db;
  return {
    // Allowlisted operations jobs (B10 registry). runJob records an
    // OperationsJobRun + audit entry; a failed run rethrows here so the
    // outbox retry/dead-letter policy applies on top.
    "operations.job": async (row) => {
      const jobKey = String(row.payload.jobKey ?? "");
      const { runJob, JOB_BY_KEY } = await import(
        "./modules/operations/jobs.js"
      );
      if (!JOB_BY_KEY.has(jobKey)) {
        throw Object.assign(new Error(`Unknown job ${jobKey}`), {
          code: "UNKNOWN_JOB",
        });
      }
      const run = await runJob(jobKey, {
        trigger: "worker",
        attempts: row.attempts,
      });
      if (run.status !== "completed") {
        throw Object.assign(new Error(`Job ${jobKey} failed`), {
          code: run.errorCode ?? "JOB_FAILED",
        });
      }
    },
    // Transactional email via the adapter. Payload carries recipient +
    // template fields only for non-sensitive notices; OTP/reset mail
    // stays synchronous in the auth flow (never queued with secrets).
    "email.send": async (row) => {
      const { to, subject, text } = row.payload as {
        to?: string;
        subject?: string;
        text?: string;
      };
      if (!to || !subject || !text) {
        throw Object.assign(new Error("email.send payload incomplete"), {
          code: "INVALID_PAYLOAD",
        });
      }
      const result = await sendEmailAdapter({
        to,
        subject,
        text,
        idempotencyKey: `outbox:${row.id}`,
      });
      if (result.status === "failed" || result.status === "not-configured") {
        throw Object.assign(new Error(`Email ${result.status}`), {
          code: result.status === "failed" ? "EMAIL_FAILED" : "EMAIL_NOT_CONFIGURED",
        });
      }
      // "accepted" is provider acceptance, not inbox delivery (phase-11).
    },
  };
}

async function main(): Promise<void> {
  if (!env.WORKER_ENABLED) {
    logger.error(
      "WORKER_ENABLED is not true; refusing to start. Set WORKER_ENABLED=true to run the background worker.",
    );
    process.exit(2);
  }
  if (!env.DATABASE_URL) {
    logger.error("DATABASE_URL is required for the worker.");
    process.exit(2);
  }
  for (const warning of envWarnings) logger.warn(warning);

  const db = getDbClient() as unknown as RawSql;
  const workerId = `${hostname()}:${process.pid}`;
  const worker = startWorker({
    workerId,
    pollMs: env.WORKER_POLL_MS,
    leaseMs: env.WORKER_LEASE_MS,
    handlers: handlers(db),
    store: pgOutboxStore(db),
  });

  // Scheduler tick: enqueue due windows (dedupeKey = job + window start).
  const tick = async () => {
    const now = Date.now();
    for (const item of SCHEDULE) {
      const windowStart = Math.floor(now / item.everyMs) * item.everyMs;
      await enqueueOutbox(db, {
        topic: "operations.job",
        payload: { jobKey: item.jobKey },
        dedupeKey: `schedule:${item.jobKey}:${windowStart}`,
      }).catch((err) =>
        logger.error("scheduler enqueue failed", { jobKey: item.jobKey, err }),
      );
    }
  };
  await tick();
  const scheduler = setInterval(() => void tick(), 60_000);
  scheduler.unref();

  let stopping = false;
  const shutdown = (signal: string) => {
    if (stopping) return;
    stopping = true;
    logger.info("worker shutting down", { signal });
    clearInterval(scheduler);
    worker.stop();
    const force = setTimeout(() => process.exit(1), 30_000);
    force.unref();
    void worker.done.then(async () => {
      await disconnectDb();
      clearTimeout(force);
      process.exit(0);
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

void main();
