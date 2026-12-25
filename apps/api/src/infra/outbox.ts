import { randomUUID } from "node:crypto";
import { logger } from "../shared/logger.js";

// B18 phase 10 — durable outbox / background-job queue on PostgreSQL.
//
// Design: producers INSERT into "OutboxEvent" in the same transaction as
// their domain write (enqueueOutbox below is raw SQL so it can run on a
// Prisma transaction client or the root client interchangeably, and so
// this file typechecks before `prisma generate` knows the new model).
// The worker is a SEPARATE process (src/worker.ts, WORKER_ENABLED=true);
// the API never auto-starts it. Until a worker is deployed, events
// accumulate as `pending` and operations jobs remain operator-processed
// from the admin Operations screen — labelled, not hidden.
//
// Delivery semantics: at-least-once. Handlers MUST be idempotent
// (dedupeKey on enqueue + idempotent domain writes). Claim uses
// FOR UPDATE SKIP LOCKED + a lease; a crashed worker's rows become
// claimable again at lease expiry. Failures retry with exponential
// backoff + jitter; after maxAttempts the row is `dead` (dead-letter:
// kept for operator inspection/replay, never silently dropped).

export interface OutboxRow {
  id: string;
  topic: string;
  payload: Record<string, unknown>;
  attempts: number;
  maxAttempts: number;
}

export type OutboxHandler = (row: OutboxRow) => Promise<void>;

/** Minimal raw-SQL surface shared by PrismaClient and tx clients. */
export interface RawSql {
  $executeRawUnsafe(query: string, ...values: unknown[]): Promise<number>;
  $queryRawUnsafe<T>(query: string, ...values: unknown[]): Promise<T>;
}

/**
 * Enqueue inside the caller's transaction. dedupeKey makes producer
 * retries / scheduler windows idempotent (ON CONFLICT DO NOTHING).
 * Payload: ids + small scalars only — never secrets, tokens or PII dumps.
 */
export async function enqueueOutbox(
  tx: RawSql,
  input: {
    topic: string;
    payload?: Record<string, unknown>;
    dedupeKey?: string;
    maxAttempts?: number;
    availableAt?: Date;
  },
): Promise<void> {
  await tx.$executeRawUnsafe(
    `INSERT INTO "OutboxEvent"
       ("id","topic","payload","status","attempts","maxAttempts","availableAt","dedupeKey","createdAt","updatedAt")
     VALUES ($1,$2,$3::jsonb,'pending',0,$4,$5,$6,now(),now())
     ON CONFLICT ("dedupeKey") DO NOTHING`,
    randomUUID(),
    input.topic,
    JSON.stringify(input.payload ?? {}),
    input.maxAttempts ?? 5,
    input.availableAt ?? new Date(),
    input.dedupeKey ?? null,
  );
}

export interface OutboxStore {
  claim(workerId: string, leaseMs: number, limit: number): Promise<OutboxRow[]>;
  complete(id: string, workerId: string): Promise<void>;
  fail(
    id: string,
    workerId: string,
    errorCode: string,
    retryAt: Date | null, // null = dead-letter
  ): Promise<void>;
  renewLease(id: string, workerId: string, leaseMs: number): Promise<void>;
}

/** PostgreSQL store. Claim is atomic across any number of workers. */
export function pgOutboxStore(db: RawSql): OutboxStore {
  return {
    async claim(workerId, leaseMs, limit) {
      return db.$queryRawUnsafe<OutboxRow[]>(
        `UPDATE "OutboxEvent" SET
           "status"='processing', "claimedBy"=$1,
           "leaseExpiresAt"=now() + ($2::int * interval '1 millisecond'),
           "attempts"="attempts"+1, "updatedAt"=now()
         WHERE "id" IN (
           SELECT "id" FROM "OutboxEvent"
           WHERE ("status"='pending' AND "availableAt" <= now())
              OR ("status"='processing' AND "leaseExpiresAt" < now())
           ORDER BY "availableAt" ASC
           LIMIT $3
           FOR UPDATE SKIP LOCKED
         )
         RETURNING "id","topic","payload","attempts","maxAttempts"`,
        workerId,
        leaseMs,
        limit,
      );
    },
    async complete(id, workerId) {
      await db.$executeRawUnsafe(
        `UPDATE "OutboxEvent" SET "status"='done', "processedAt"=now(),
           "claimedBy"=NULL, "leaseExpiresAt"=NULL, "updatedAt"=now()
         WHERE "id"=$1 AND "claimedBy"=$2`,
        id,
        workerId,
      );
    },
    async fail(id, workerId, errorCode, retryAt) {
      if (retryAt === null) {
        await db.$executeRawUnsafe(
          `UPDATE "OutboxEvent" SET "status"='dead', "lastErrorCode"=$3,
             "claimedBy"=NULL, "leaseExpiresAt"=NULL, "updatedAt"=now()
           WHERE "id"=$1 AND "claimedBy"=$2`,
          id,
          workerId,
          errorCode,
        );
      } else {
        await db.$executeRawUnsafe(
          `UPDATE "OutboxEvent" SET "status"='pending', "availableAt"=$3,
             "lastErrorCode"=$4, "claimedBy"=NULL, "leaseExpiresAt"=NULL,
             "updatedAt"=now()
           WHERE "id"=$1 AND "claimedBy"=$2`,
          id,
          workerId,
          retryAt,
          errorCode,
        );
      }
    },
    async renewLease(id, workerId, leaseMs) {
      await db.$executeRawUnsafe(
        `UPDATE "OutboxEvent"
           SET "leaseExpiresAt"=now() + ($3::int * interval '1 millisecond'),
               "updatedAt"=now()
         WHERE "id"=$1 AND "claimedBy"=$2 AND "status"='processing'`,
        id,
        workerId,
        leaseMs,
      );
    },
  };
}

/** Exponential backoff with full jitter, capped. attempt is 1-based. */
export function backoffMs(attempt: number, baseMs = 5_000, capMs = 15 * 60_000): number {
  const ceiling = Math.min(capMs, baseMs * 2 ** Math.max(0, attempt - 1));
  return Math.floor(Math.random() * ceiling);
}

export interface WorkerOptions {
  workerId: string;
  pollMs: number;
  leaseMs: number;
  batchSize?: number;
  handlers: Record<string, OutboxHandler>;
  store: OutboxStore;
  /** Injectable sleep for tests. */
  sleep?: (ms: number) => Promise<void>;
}

export interface WorkerHandle {
  /** Resolves when the loop has fully stopped (graceful shutdown). */
  done: Promise<void>;
  stop(): void;
  stats(): { claimed: number; done: number; retried: number; dead: number };
}

/**
 * Worker loop: claim → handle (with lease heartbeat) → complete /
 * retry-with-backoff / dead-letter. Unknown topics dead-letter
 * immediately (allowlist only — no arbitrary job names). stop() lets
 * in-flight handlers finish, then resolves; unclaimed rows stay pending.
 */
export function startWorker(options: WorkerOptions): WorkerHandle {
  const batchSize = options.batchSize ?? 10;
  const sleep =
    options.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const stats = { claimed: 0, done: 0, retried: 0, dead: 0 };
  let stopping = false;

  async function processRow(row: OutboxRow): Promise<void> {
    const handler = options.handlers[row.topic];
    if (!handler) {
      stats.dead += 1;
      logger.error("outbox: unknown topic, dead-lettering", {
        topic: row.topic,
        eventId: row.id,
      });
      await options.store.fail(row.id, options.workerId, "UNKNOWN_TOPIC", null);
      return;
    }
    const heartbeat = setInterval(() => {
      void options.store
        .renewLease(row.id, options.workerId, options.leaseMs)
        .catch(() => {});
    }, Math.max(1_000, Math.floor(options.leaseMs / 3)));
    heartbeat.unref?.();
    try {
      await handler(row);
      await options.store.complete(row.id, options.workerId);
      stats.done += 1;
    } catch (err) {
      const code =
        (err as { code?: string }).code?.slice(0, 64) ?? "HANDLER_FAILED";
      if (row.attempts >= row.maxAttempts) {
        stats.dead += 1;
        logger.error("outbox: dead-letter after max attempts", {
          topic: row.topic,
          eventId: row.id,
          attempts: row.attempts,
          errorCode: code,
        });
        await options.store.fail(row.id, options.workerId, code, null);
      } else {
        stats.retried += 1;
        const retryAt = new Date(Date.now() + backoffMs(row.attempts));
        logger.warn("outbox: handler failed, scheduling retry", {
          topic: row.topic,
          eventId: row.id,
          attempts: row.attempts,
          errorCode: code,
        });
        await options.store.fail(row.id, options.workerId, code, retryAt);
      }
    } finally {
      clearInterval(heartbeat);
    }
  }

  const done = (async () => {
    logger.info("outbox worker started", {
      workerId: options.workerId,
      pollMs: options.pollMs,
      leaseMs: options.leaseMs,
      topics: Object.keys(options.handlers),
    });
    while (!stopping) {
      let rows: OutboxRow[] = [];
      try {
        rows = await options.store.claim(
          options.workerId,
          options.leaseMs,
          batchSize,
        );
      } catch (err) {
        // DB unavailable: back off one poll interval, never crash-loop.
        logger.error("outbox claim failed; retrying after poll interval", {
          err,
        });
        await sleep(options.pollMs);
        continue;
      }
      if (rows.length === 0) {
        await sleep(options.pollMs);
        continue;
      }
      stats.claimed += rows.length;
      // Sequential per batch: bounded concurrency by design (scale by
      // running more worker processes; SKIP LOCKED keeps claims disjoint).
      for (const row of rows) await processRow(row);
    }
    logger.info("outbox worker stopped", { ...stats });
  })();

  return {
    done,
    stop() {
      stopping = true;
    },
    stats: () => ({ ...stats }),
  };
}
